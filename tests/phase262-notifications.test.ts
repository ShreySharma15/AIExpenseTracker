import test from "node:test";
import assert from "node:assert/strict";
import { createECDH, randomBytes } from "node:crypto";
import { isolatedDatabase } from "./helpers/isolated-db.ts";
import {
  notificationPreferences,
  spendingFacts,
  notificationPlans,
  channelsFor,
  inQuiet,
  genericNotification,
  type SpendingContext,
} from "../src/domain/notifications.ts";
import {
  pushEndpoint,
  publicAddress,
  pinnedLookup,
  validateSubscription,
  pushOutcome,
} from "../src/server/notifications/transport.ts";
const owner = "26200000-0000-4000-8000-000000000001",
  other = "26200000-0000-4000-8000-000000000002";
test("notification defaults, IST slots, coalescing, no enable backfill, privacy and exact abnormal calendar arithmetic", () => {
  const p = notificationPreferences.parse({ enabled: true });
  const c: SpendingContext = {
    today: "2026-12-06",
    first: "2026-11-01",
    days: [
      { day: "2026-11-20", paise: "140000", entries: 1 },
      { day: "2026-12-06", paise: "30000", entries: 1 },
    ],
    categories: [],
    digest: "x",
  };
  assert.equal(notificationPreferences.parse({}).enabled, false);
  assert.equal(p.telegram, false);
  assert.deepEqual(channelsFor(p, "daily"), ["pwa"]);
  assert.equal(inQuiet(p, "22:01"), true);
  assert.equal(inQuiet(p, "08:00"), false);
  const plans = notificationPlans(
    p,
    c,
    new Date("2026-12-06T16:30:00Z"),
    "2026-12-01T00:00:00Z",
  );
  assert.deepEqual(plans[0].types, ["daily", "weekly"]);
  assert.equal(plans.length, 1);
  assert.equal(
    notificationPlans(
      p,
      c,
      new Date("2026-12-06T16:31:00Z"),
      "2026-12-06T16:30:30Z",
    ).length,
    0,
  );
  const facts = spendingFacts(c, p);
  assert.equal(facts.baselineDays, 30);
  assert.equal(facts.baseline, 140000n);
  assert.equal(facts.abnormal, true);
  assert.equal(spendingFacts({ ...c, first: "2026-12-01" }, p).abnormal, false);
  assert.equal(
    spendingFacts(
      { ...c, days: [{ day: c.today, paise: "29999", entries: 1 }] },
      p,
    ).abnormal,
    false,
  );
  assert.equal(
    spendingFacts({ ...c, days: [{ day: c.today, paise: "0", entries: 1 }] }, p)
      .today.entries,
    1,
  );
  const payload = JSON.stringify(genericNotification(["weekly"], c.today));
  assert.doesNotMatch(payload, /300|140|Food|entries|₹/u);
});
test("push endpoint, DNS public-address, valid curve and definite rejection guards", () => {
  for (const url of [
    "http://fcm.googleapis.com/fcm/send/x",
    "https://fcm.googleapis.com.evil.invalid/fcm/send/x",
    "https://user" + String.fromCharCode(64) + "fcm.googleapis.com/fcm/send/x",
    "https://127.0.0.1/x",
    "https://fcm.googleapis.com/fcm/send/x?redirect=x",
    "https://fcm.googleapis.com:444/fcm/send/x",
    "https://fcm.googleapis.com/fcm/send/x#x",
  ])
    assert.throws(() => pushEndpoint(url));
  assert.equal(
    pushEndpoint("https://fcm.googleapis.com/fcm/send/synthetic-token")
      .hostname,
    "fcm.googleapis.com",
  );
  for (const ip of [
    "127.0.0.1",
    "10.2.3.4",
    "100.64.1.1",
    "169.254.169.254",
    "192.168.1.1",
    "::1",
    "::ffff:127.0.0.1",
    "fc00::1",
    "2001:db8::1",
    "2002::1",
    "64:ff9b::7f00:1",
  ])
    assert.equal(publicAddress(ip), false, ip);
  const lookup = pinnedLookup([{ address: "8.8.8.8", family: 4 }]);
  lookup("fcm.googleapis.com", { all: true }, (err, address) => {
    assert.equal(err, null);
    assert.deepEqual(address, [{ address: "8.8.8.8", family: 4 }]);
  });
  lookup("fcm.googleapis.com", { all: false }, (err, address, family) => {
    assert.equal(err, null);
    assert.equal(address, "8.8.8.8");
    assert.equal(family, 4);
  });
  assert.equal(publicAddress("8.8.8.8"), true);
  assert.equal(publicAddress("2606:4700:4700::1111"), true);
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  validateSubscription({
    endpoint: "https://fcm.googleapis.com/fcm/send/synthetic-token",
    keys: {
      p256dh: ecdh.getPublicKey().toString("base64url"),
      auth: randomBytes(16).toString("base64url"),
    },
  });
  assert.throws(() =>
    validateSubscription({
      endpoint: "https://fcm.googleapis.com/fcm/send/x",
      keys: { p256dh: "x", auth: "x" },
    }),
  );
  assert.equal(pushOutcome(410).error, "subscription_gone");
  assert.equal(pushOutcome(429).state, "retry");
  assert.equal(pushOutcome(503).state, "uncertain");
});
test("isolated notification schema: owner denial, private subscriptions, canonical metrics, unique slots, fenced leases and uncertain acceptance", async () => {
  const db = await isolatedDatabase([owner, other]);
  const call = async (name: string, action: string, value: object = {}) =>
    (
      await db.query<{ v: unknown }>(
        `select public.${name}($1,$2,$3::jsonb) v`,
        [owner, action, JSON.stringify(value)],
      )
    ).rows[0].v;
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      owner,
    ]);
    await call("notification_control", "preferences", { enabled: true });
    for (const invalid of [
      { minimum_days: 91 },
      { multiplier_tenths: 25.5 },
      { minimum_paise: 30000 },
      { weekly_day: "0" },
      { image_percent: 1.2 },
      { daily_time: null },
    ])
      await assert.rejects(() =>
        call("notification_control", "preferences", invalid),
      );
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      other,
    ]);
    await assert.rejects(() => call("notification_control", "get"));
    await db.exec("set role authenticated");
    await assert.rejects(() =>
      db.query("select endpoint from public.notification_subscriptions"),
    );
    await db.exec(
      "reset role;select set_config('request.jwt.claim.sub','',false);select set_config('request.jwt.claim.role','service_role',false)",
    );
    const plan = {
      revision: 2,
      due: new Date().toISOString(),
      key: "scheduled:test",
      types: ["daily", "weekly"],
      expires: new Date(Date.now() + 600000).toISOString(),
      destinations: ["telegram"],
      destination_types: { telegram: ["daily", "weekly"] },
    };
    await call("notification_worker", "enqueue", plan);
    await call("notification_worker", "enqueue", plan);
    await call("notification_worker", "enqueue", {
      ...plan,
      key: "another-time",
    });
    assert.equal(
      (
        await db.query<{ n: number }>(
          "select count(*)::int n from public.notification_deliveries",
        )
      ).rows[0].n,
      1,
    );
    const d = (await call("notification_worker", "claim")) as {
      id: string;
      lease_token: string;
    };
    assert.ok(d.id);
    assert.equal(await call("notification_worker", "claim"), null);
    assert.equal(
      await call("notification_worker", "begin", {
        id: d.id,
        token: crypto.randomUUID(),
        revision: 2,
      }),
      false,
    );
    const digest = (
      (await call("notification_worker", "context")) as SpendingContext
    ).digest;
    assert.equal(
      await call("notification_worker", "begin", {
        id: d.id,
        token: d.lease_token,
        revision: 2,
        digest,
        types: ["daily"],
        template: "generic",
      }),
      true,
    );
    await db.exec(
      "update public.notification_deliveries set lease_until=clock_timestamp()-interval '1 second'",
    );
    assert.equal(await call("notification_worker", "claim"), null);
    assert.equal(
      (
        await db.query<{ state: string }>(
          "select state from public.notification_deliveries",
        )
      ).rows[0].state,
      "uncertain",
    );
    assert.equal(
      await call("notification_worker", "finish", {
        id: d.id,
        token: d.lease_token,
        state: "accepted",
      }),
      false,
    );
    await call("notification_control", "test");
    await assert.rejects(() => call("notification_control", "test"));
    const context = (await call(
      "notification_worker",
      "context",
    )) as SpendingContext;
    assert.equal(context.first, null);
    assert.deepEqual(context.days, []);
    const history = JSON.stringify(await call("notification_control", "get"));
    assert.doesNotMatch(history, /auth_key|endpoint|p256dh|lease_token/u);
  } finally {
    await db.close();
  }
});
