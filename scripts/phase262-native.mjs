import {
  encryptBackup,
  decryptBackup,
} from "../src/server/exports/encryption.ts";
// Native synthetic application drill ONLY. No source service/env file is read.
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { readFile, writeFile, mkdir, readdir, unlink } from "node:fs/promises";
import { resolve, join } from "node:path";
import { randomUUID, randomBytes, createECDH } from "node:crypto";
assert.equal(process.argv.length, 2, "Synthetic only");
const bin = resolve("private/postgresql17/pgsql/bin"),
  stamp = Date.now().toString(36),
  target = "phase262_synthetic_target_" + stamp;
const folder = resolve("private/native-drills/" + stamp);
await mkdir(folder, { recursive: true });
const env = {
  ...process.env,
  PGPASSFILE: resolve("private/native-pg17/pgpass.conf"),
  PGSERVICE: "",
  PGDATABASE: "",
  PGHOST: "127.0.0.1",
  PGPORT: "55432",
  PGUSER: "expense_local_admin",
  PGPASSWORD: "",
  PGSSLMODE: "disable",
  PGCLIENTENCODING: "UTF8",
  PGAPPNAME: "phase25-isolated-verification",
  PGOPTIONS: "-c statement_timeout=20000 -c lock_timeout=12000",
};
delete env.PGSERVICE;
delete env.PGPASSWORD;
const args = (db) => [
  "-h",
  "127.0.0.1",
  "-p",
  "55432",
  "-U",
  "expense_local_admin",
  "-d",
  db,
];
const q = (v) =>
  v === null
    ? "null"
    : typeof v === "boolean"
      ? String(v)
      : typeof v === "number"
        ? String(v)
        : "'" +
          String(typeof v === "object" ? JSON.stringify(v) : v).replaceAll(
            "'",
            "''",
          ) +
          "'";
function sql(db, input) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      join(bin, "psql.exe"),
      [
        "-X",
        "-w",
        "-qAt",
        "-v",
        "ON_ERROR_STOP=1",
        "-v",
        "VERBOSITY=sqlstate",
        ...args(db),
      ],
      { env, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] },
    );
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    let out = "",
      err = "";
    child.stdout.on("data", (v) => (out += v));
    child.stderr.on("data", (v) => (err += v));
    child.once("error", reject);
    child.once("close", (code) =>
      code === 0
        ? resolve(out.trim())
        : reject(
            Object.assign(Error("Native SQL rejected"), {
              state: /ERROR:\s*([A-Z0-9]{5})/u.exec(err)?.[1] ?? "unknown",
            }),
          ),
    );
    child.stdin.end(input + "\n");
  });
}
const invoke = (name, parameters) =>
  `public.${name}(${Object.entries(parameters)
    .map(([k, v]) => {
      assert.match(k, /^p_[a-z0-9_]+$/u);
      return k + "=>" + q(k === "p_value" ? JSON.stringify(v) : v);
    })
    .join(",")})`;
const service =
  "set role service_role;select set_config('request.jwt.claim.role','service_role',false) is not null;";
async function rpc(owner, name, parameters = {}) {
  const output = await sql(
    target,
    service +
      `select to_jsonb(${invoke(name, { p_owner: owner, ...parameters })})::text;`,
  );
  return JSON.parse(output.split("\n").at(-1));
}
async function fresh() {
  const owner = randomUUID(),
    person = randomUUID();
  await sql(
    target,
    `insert into auth.users values(${q(owner)});insert into public.people(id,owner_id,display_name) values(${q(person)},${q(owner)},'Synthetic native person');`,
  );
  return { owner, person };
}
const scalar = async (input) =>
  JSON.parse(await sql(target, `select to_jsonb((${input}))::text;`));
const count = (table, owner) =>
  scalar(
    `select count(*)::int from public.${table} where owner_id=${q(owner)}`,
  );
const reconcile = async (owner) => {
  const result = await sql(
    target,
    `set role authenticated;select set_config('request.jwt.claim.sub',${q(owner)},false) is not null;select public.phase2_reconcile();`,
  );
  assert.equal(result.split("\n").at(-1), "t");
};
async function held(input) {
  const child = spawn(
    join(bin, "psql.exe"),
    ["-X", "-w", "-qAt", "-v", "ON_ERROR_STOP=1", ...args(target)],
    { env, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] },
  );
  let out = "",
    err = "";
  const done = new Promise((resolve, reject) => {
    child.stderr.on("data", (v) => (err += v));
    child.once("close", (code) =>
      code === 0 ? resolve() : reject(Error("Held native transaction failed")),
    );
  });
  void done.catch(() => {});
  const ready = new Promise((resolve, reject) => {
    child.stdout.on("data", (v) => {
      out += v;
      if (out.includes("LOCK_HELD")) resolve();
    });
    child.once("error", reject);
    child.once("close", (code) => {
      if (code !== 0) reject(Error("Native lock setup failed"));
    });
  });
  child.stdin.write("begin;" + input + "\n\\echo LOCK_HELD\n");
  await ready;
  return {
    release: async () => {
      child.stdin.end("commit;\n\\q\n");
      await done;
      void err;
    },
  };
}
const checks = [];
const record = (name) => {
  checks.push(name);
  console.log("PASS " + name);
};
const bootstrap = async (db, owners) =>
  sql(
    db,
    `create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.role() returns text language sql stable as $$select current_setting('request.jwt.claim.role',true)$$;grant usage on schema auth to authenticated,service_role;${owners.map((id) => `insert into auth.users values(${q(id)});`).join("")}`,
  );

let created = false,
  restoredCreated = false;
const restored = target + "_restore";
try {
  const identity = JSON.parse(
    await sql(
      "postgres",
      "select jsonb_build_object('host',inet_server_addr()::text,'port',inet_server_port(),'major',current_setting('server_version_num')::int/10000)::text;",
    ),
  );
  assert.equal(identity.host, "127.0.0.1/32");
  assert.equal(identity.port, 55432);
  assert.equal(identity.major, 17);
  await sql("postgres", `create database ${target};`);
  created = true;
  await bootstrap(target, []);
  for (const f of (await readdir("supabase/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await sql(target, await readFile("supabase/migrations/" + f, "utf8"));
  const { owner } = await fresh();
  const call = (action, p = {}) =>
    rpc(owner, "notification_worker", { p_action: action, p_value: p });
  await rpc(owner, "notification_control", {
    p_action: "preferences",
    p_value: { enabled: true },
  });
  const plan = {
    key: "scheduled:synthetic",
    types: ["daily"],
    revision: 2,
    due: new Date().toISOString(),
    expires: new Date(Date.now() + 600000).toISOString(),
    destinations: ["telegram"],
    destination_types: { telegram: ["daily"] },
  };
  await Promise.all([call("enqueue", plan), call("enqueue", plan)]);
  assert.equal(await count("notification_deliveries", owner), 1);
  record(
    "two independent native enqueue connections create exactly one logical slot/delivery",
  );
  const claims = await Promise.all([call("claim"), call("claim")]);
  assert.equal(claims.filter(Boolean).length, 1);
  const d = claims.find(Boolean);
  record("two independent native claim connections produce a single lease");
  const context = await call("context");
  assert.equal(
    await call("begin", {
      id: d.id,
      token: d.lease_token,
      revision: 2,
      digest: context.digest,
      types: ["daily"],
    }),
    true,
  );
  await sql(
    target,
    `update public.notification_deliveries set lease_until=clock_timestamp()-interval '1 second' where id=${q(d.id)}`,
  );
  assert.equal(await call("claim"), null);
  assert.equal(
    await scalar(
      `select state='uncertain' from public.notification_deliveries where id=${q(d.id)}`,
    ),
    true,
  );
  assert.equal(
    await call("finish", { id: d.id, token: d.lease_token, state: "accepted" }),
    false,
  );
  record(
    "expired attempted lease is uncertain and stale token cannot finish/retry",
  );
  await rpc(owner, "notification_control", {
    p_action: "preferences",
    p_value: { enabled: false },
  });
  await rpc(owner, "notification_control", {
    p_action: "preferences",
    p_value: { enabled: true },
  });
  await call("enqueue", {
    ...plan,
    key: "abnormal:stale",
    types: ["abnormal"],
    destination_types: { telegram: ["abnormal"] },
  });
  assert.equal(await count("notification_events", owner), 1);
  record("stale planning revision cannot backfill after disable/re-enable");
  // A separate row lock must not roll back or indefinitely delay a canonical write.
  await sql(
    target,
    `insert into public.notification_signals(owner_id) values(${q(owner)}) on conflict do nothing`,
  );
  const lock = await held(
    `select 1 from public.notification_signals where owner_id=${q(owner)} for update;`,
  );
  try {
    const started = Date.now();
    await sql(
      target,
      `set statement_timeout='2s';${service}select public.phase25_mutate(${q(owner)},'notification-signal-lock','personal_add',${q({ items: [{ occurred_on: "2026-12-03", paise: "1", description: "Fictional signal-lock tea", category: "Food" }] })}::jsonb);`,
    );
    assert.ok(Date.now() - started < 2000);
    assert.equal(await count("expenses", owner), 1);
  } finally {
    await lock.release();
  }
  record(
    "locked notification signal never rolls back canonical expense under short statement timeout",
  );
  // Force an advisory wait across event expiry. tm must be sampled after the wait.
  const revision = (await call("state")).revision;
  await call("enqueue", {
    ...plan,
    key: "abnormal:expiry",
    types: ["abnormal"],
    revision,
    due: new Date().toISOString(),
    expires: new Date(Date.now() + 10000).toISOString(),
    destination_types: { telegram: ["abnormal"] },
  });
  const exp = await call("claim");
  assert.ok(exp);
  await sql(
    target,
    `update public.notification_deliveries set expires_at=clock_timestamp()+interval '3 seconds' where id=${q(exp.id)}`,
  );
  const validDigest = (await call("context")).digest;
  const wait = await held(
    `select pg_advisory_xact_lock(hashtextextended('notifications:'||${q(owner)},0));`,
  );
  const pending = call("begin", {
    id: exp.id,
    token: exp.lease_token,
    revision,
    digest: validDigest,
    types: ["abnormal"],
  });
  // Use a valid digest and types so only the expired-time fence rejects this begin.
  try {
    let blocked = false;
    for (let i = 0; i < 20; i++) {
      blocked = await scalar(
        "select exists(select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and application_name='phase25-isolated-verification')",
      );
      if (blocked) break;
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.equal(
      blocked,
      true,
      "begin must actually wait on the independent owner lock",
    );
    await new Promise((r) => setTimeout(r, 3100));
  } finally {
    await wait.release();
  }
  assert.equal(await pending, false);
  record("begin blocked across expiry uses fresh lock-acquisition time");
  await reconcile(owner);
  record(
    "canonical financial reconciliation remains exact after notification concurrency probes",
  );
  // Native post-migration backup includes private operational credentials, while
  // logical financial exports exclude them. Only fictional local state is used.
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  const pair = ecdh.getPublicKey().toString("base64url"),
    auth = randomBytes(16).toString("base64url");
  await rpc(owner, "notification_control", {
    p_action: "register",
    p_value: {
      device: randomUUID(),
      label: "Fictional backup device",
      endpoint: "https://fcm.googleapis.com/fcm/send/SYNTHETIC-native-backup",
      p256dh: pair,
      auth,
      key_version: "synthetic",
    },
  });
  const expected = await scalar(
    "select md5(coalesce(jsonb_agg(to_jsonb(s) order by id)::text,'')) from public.notification_subscriptions s",
  );
  const logical = await rpc(owner, "phase25_recovery_snapshot");
  assert.ok(!JSON.stringify(logical).includes(auth));
  assert.ok(!("notification_subscriptions" in logical.tables));
  const plain = join(folder, "synthetic-notifications.dump"),
    encrypted = join(folder, "synthetic-notifications.enc");
  execFileSync(
    join(bin, "pg_dump.exe"),
    [
      "-w",
      ...args(target),
      "--format=custom",
      "--schema=public",
      "--no-owner",
      "--file",
      plain,
    ],
    { env, windowsHide: true, stdio: "pipe" },
  );
  const key = randomBytes(32),
    bytes = await readFile(plain),
    cipher = encryptBackup(bytes, key);
  await writeFile(encrypted, cipher, { flag: "wx", mode: 0o600 });
  assert.ok(decryptBackup(cipher, key).equals(bytes));
  await unlink(plain);
  await writeFile(plain, decryptBackup(cipher, key), {
    flag: "wx",
    mode: 0o600,
  });
  await sql("postgres", `create database ${restored};`);
  restoredCreated = true;
  await bootstrap(restored, [owner]);
  const list = execFileSync(join(bin, "pg_restore.exe"), ["--list", plain], {
    env,
    encoding: "utf8",
    windowsHide: true,
  });
  const toc = join(folder, "notification-restore.list");
  await writeFile(
    toc,
    list
      .split("\n")
      .map((line) => (/ SCHEMA - public /u.test(line) ? ";" + line : line))
      .join("\n"),
  );
  execFileSync(
    join(bin, "pg_restore.exe"),
    [
      "-w",
      ...args(restored),
      "--no-owner",
      "--exit-on-error",
      "--single-transaction",
      "--use-list",
      toc,
      plain,
    ],
    { env, windowsHide: true, stdio: "pipe" },
  );
  const actual = JSON.parse(
    await sql(
      restored,
      "select to_jsonb(md5(coalesce(jsonb_agg(to_jsonb(s) order by id)::text,'')))::text from public.notification_subscriptions s;",
    ),
  );
  assert.equal(actual, expected);
  await sql(
    restored,
    service +
      `select public.notification_control(${q(owner)},'preferences','{"enabled":false}');`,
  );
  assert.equal(
    (
      await sql(
        restored,
        service +
          `select (public.notification_control(${q(owner)},'get')->'preferences'->>'enabled')::boolean;`,
      )
    )
      .split("\n")
      .at(-1),
    "f",
  );
  await unlink(plain);
  await unlink(toc); // Encryption key is ephemeral and never printed or persisted.
  record(
    "post020 native encrypted archive restores notification credentials exactly; ledger export excludes them; restored outbound consent disabled",
  );
  const pacedOwner = (await fresh()).owner;
  await rpc(pacedOwner, "notification_control", {
    p_action: "preferences",
    p_value: { enabled: true, telegram: true, pwa: false },
  });
  const pacing = (action, p = {}) =>
    rpc(pacedOwner, "notification_worker", { p_action: action, p_value: p });
  for (const type of ["daily", "weekly"])
    await pacing("enqueue", {
      key: "native:pace:" + type,
      types: [type],
      revision: 2,
      due: new Date().toISOString(),
      expires: new Date(Date.now() + 600000).toISOString(),
      destinations: ["telegram"],
      destination_types: { telegram: [type] },
    });
  const simultaneous = await Promise.all([pacing("claim"), pacing("claim")]);
  assert.equal(simultaneous.filter(Boolean).length, 1);
  const first = simultaneous.find(Boolean);
  assert.equal(
    await pacing("begin", {
      id: first.id,
      token: first.lease_token,
      revision: 2,
      digest: (await pacing("context")).digest,
      types: first.types,
    }),
    true,
  );
  await pacing("finish", {
    id: first.id,
    token: first.lease_token,
    state: "accepted",
  });
  assert.equal(await pacing("claim"), null);
  await new Promise((r) => setTimeout(r, 2100));
  const next = await pacing("claim");
  assert.ok(next);
  await pacing("finish", {
    id: next.id,
    token: next.lease_token,
    state: "suppressed",
    error: "synthetic_pacing_complete",
  });
  record(
    "two independent workers cannot claim distinct Telegram deliveries together; next send waits durable post-send pacing without locks across I/O",
  );
  await writeFile(
    join(folder, "phase262-result.json"),
    JSON.stringify(
      {
        scope: "isolated synthetic PG17 independent connections only",
        checks,
        production: false,
        providerCalls: 0,
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({
      passed: checks.length,
      evidence: join(folder, "phase262-result.json"),
    }),
  );
} catch (e) {
  console.error(
    "Phase262 native verification failed safely: " +
      (e.state ?? e.code ?? e.message),
  );
  process.exitCode = 1;
} finally {
  for (const name of [
    "synthetic-notifications.dump",
    "notification-restore.list",
  ])
    await unlink(join(folder, name)).catch((e) => {
      if (e.code !== "ENOENT")
        console.error(
          "Private synthetic plaintext cleanup requires inspection.",
        );
    });
  if (restoredCreated)
    await sql("postgres", `drop database ${restored} with(force);`);
  if (created) await sql("postgres", `drop database ${target} with(force);`);
}
