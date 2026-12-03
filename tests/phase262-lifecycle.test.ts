import test from "node:test";
import assert from "node:assert/strict";
import { createECDH, randomBytes } from "node:crypto";
import * as webPush from "web-push";
import { isolatedDatabase } from "./helpers/isolated-db.ts";
import {
  notificationPreferences,
  spendingFacts,
  channelsFor,
  type SpendingContext,
} from "../src/domain/notifications.ts";
test("offline Web Push4 generates a bounded standard aes128gcm/VAPID request without any provider call", () => {
  const pair = createECDH("prime256v1");
  pair.generateKeys();
  const keys = webPush.generateVAPIDKeys();
  const request = webPush.generateRequestDetails(
    {
      endpoint: "https://fcm.googleapis.com/fcm/send/SYNTHETIC",
      keys: {
        p256dh: pair.getPublicKey().toString("base64url"),
        auth: randomBytes(16).toString("base64url"),
      },
    },
    JSON.stringify({
      title: "Stash",
      body: "Synthetic generic check-in",
      url: "/notifications",
    }),
    {
      TTL: 120,
      contentEncoding: "aes128gcm",
      vapidDetails: { subject: "https://example.invalid", ...keys },
    },
  );
  assert.ok(request.body?.length);
  assert.equal(request.headers.TTL, 120);
  assert.equal(request.headers["Content-Encoding"], "aes128gcm");
  assert.match(String(request.headers.Authorization), /^vapid /u);
});
test("matched completed weekdays, zero baselines, first-activity observation and channel overrides use truthful facts", () => {
  const p = notificationPreferences.parse({
    enabled: true,
    telegram: true,
    daily_channel: "pwa",
    weekly_channel: "both",
  });
  assert.deepEqual(channelsFor(p, "daily"), ["pwa"]);
  assert.deepEqual(channelsFor(p, "weekly"), ["pwa", "telegram"]);
  const c: SpendingContext = {
    today: "2026-12-06",
    first: "2026-11-01",
    days: [
      { day: "2026-11-23", paise: "10000", entries: 1 },
      { day: "2026-11-30", paise: "20000", entries: 1 },
      { day: "2026-12-06", paise: "99999", entries: 1 },
    ],
    categories: [],
    digest: "fictional",
  };
  const f = spendingFacts(c, p);
  assert.equal(f.comparable, 20000n);
  assert.equal(f.prior, 10000n);
  assert.equal(f.change, "100");
  assert.equal(f.week, 119999n);
  assert.equal(spendingFacts({ ...c, days: [] }, p).change, null);
  assert.equal(spendingFacts({ ...c, today: "2026-12-07" }, p).change, null);
  assert.equal(spendingFacts({ ...c, first: "2026-12-01" }, p).enough, false);
  assert.equal(spendingFacts({ ...c, first: null }, p).baselineDays, 0);
});
test("isolated subscription retries/renewals, type consent changes, retry cap and404 revocation preserve delivery identities", async () => {
  const owner = "26220000-0000-4000-8000-000000000001",
    db = await isolatedDatabase([owner]);
  const control = async (action: string, value: object = {}) =>
    (
      await db.query<{ v: Record<string, unknown> }>(
        "select public.notification_control($1,$2,$3::jsonb) v",
        [owner, action, JSON.stringify(value)],
      )
    ).rows[0].v;
  const worker = async (action: string, value: object = {}) =>
    (
      await db.query<{ v: unknown }>(
        "select public.notification_worker($1,$2,$3::jsonb) v",
        [owner, action, JSON.stringify(value)],
      )
    ).rows[0].v;
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      owner,
    ]);
    await control("preferences", { enabled: true });
    const pair = createECDH("prime256v1");
    pair.generateKeys();
    const device = crypto.randomUUID();
    const sub = {
      device,
      label: "Fictional browser",
      endpoint: "https://fcm.googleapis.com/fcm/send/SYNTHETIC-a",
      p256dh: pair.getPublicKey().toString("base64url"),
      auth: randomBytes(16).toString("base64url"),
      key_version: "synthetic-v1",
    };
    await control("register", sub);
    await control("register", sub);
    const generation = async () =>
      (
        await db.query<{ generation: number }>(
          "select generation from public.notification_subscriptions",
        )
      ).rows[0].generation;
    assert.equal(await generation(), 1);
    await db.exec(
      "select set_config('request.jwt.claim.role','service_role',false)",
    );
    const state = (await worker("state")) as {
      revision: number;
      devices: { id: string }[];
    };
    const id = state.devices[0].id;
    const plan = {
      key: "scheduled:lifecycle",
      types: ["daily", "weekly"],
      revision: state.revision,
      due: new Date().toISOString(),
      expires: new Date(Date.now() + 600000).toISOString(),
      destinations: [id],
      destination_types: { [id]: ["daily", "weekly"] },
    };
    await worker("enqueue", plan);
    const claimed = (await worker("claim")) as {
      id: string;
      lease_token: string;
    };
    await control("register", {
      ...sub,
      endpoint: "https://fcm.googleapis.com/fcm/send/SYNTHETIC-b",
    });
    assert.equal(await generation(), 2);
    const digest = ((await worker("context")) as SpendingContext).digest;
    assert.equal(
      await worker("begin", {
        id: claimed.id,
        token: claimed.lease_token,
        revision: state.revision,
        digest,
        types: ["daily", "weekly"],
      }),
      false,
    );
    await control("preferences", { weekly: false });
    const changed = (await worker("state")) as { revision: number };
    for (let attempt = 1; attempt <= 3; attempt++) {
      const d = (await worker("claim")) as {
        id: string;
        lease_token: string;
        generation: number;
      };
      assert.ok(d);
      assert.equal(d.generation, 2);
      assert.equal(
        await worker("begin", {
          id: d.id,
          token: d.lease_token,
          revision: changed.revision,
          digest,
          types: ["daily"],
        }),
        true,
      );
      await worker("finish", {
        id: d.id,
        token: d.lease_token,
        state: "retry",
        error: "provider_rate_limit",
      });
      assert.equal(
        await worker("finish", {
          id: d.id,
          token: d.lease_token,
          state: "accepted",
        }),
        false,
      );
      await db.exec(
        "update public.notification_deliveries set next_attempt=clock_timestamp()-interval '1 second'",
      );
    }
    assert.equal(await worker("claim"), null);
    const row = (
      await db.query<{ state: string; attempts: number; types: string[] }>(
        "select state,attempts,types from public.notification_deliveries",
      )
    ).rows[0];
    assert.equal(row.state, "failed");
    assert.equal(row.attempts, 3);
    assert.deepEqual(row.types, ["daily"]);
    await worker("enqueue", {
      ...plan,
      key: "abnormal:lifecycle",
      types: ["abnormal"],
      revision: changed.revision,
      destination_types: { [id]: ["abnormal"] },
      due: new Date().toISOString(),
    });
    const gone = (await worker("claim")) as { id: string; lease_token: string };
    assert.ok(gone);
    await worker("finish", {
      id: gone.id,
      token: gone.lease_token,
      state: "failed",
      error: "subscription_gone",
    });
    const revoked = (
      await db.query<{ active: boolean; endpoint: null; auth_key: null }>(
        "select active,endpoint,auth_key from public.notification_subscriptions",
      )
    ).rows[0];
    assert.equal(revoked.active, false);
    assert.equal(revoked.endpoint, null);
    assert.equal(revoked.auth_key, null);
    const rebound = crypto.randomUUID();
    await control("register", {
      ...sub,
      device: rebound,
      endpoint: "https://fcm.googleapis.com/fcm/send/SYNTHETIC-b",
    });
    assert.equal(
      (
        await db.query<{ n: number }>(
          "select count(*)::int n from public.notification_subscriptions",
        )
      ).rows[0].n,
      1,
    );
    const remote = crypto.randomUUID();
    await control("register", {
      ...sub,
      device: remote,
      label: "Fictional browser",
      endpoint: "https://fcm.googleapis.com/fcm/send/SYNTHETIC-remote",
    });
    const devices = (await control("get", { device: rebound })).devices as {
      id: string;
      current: boolean;
    }[];
    assert.equal(devices.filter((d) => d.current).length, 1);
    const remoteRow = devices.find((d) => !d.current)!;
    await control("revoke", { id: remoteRow.id });
    assert.equal(
      (
        (await control("get", { device: rebound })).devices as {
          current: boolean;
          active: boolean;
        }[]
      ).find((d) => d.current)!.active,
      true,
    );
    const history = JSON.stringify(await control("get"));
    assert.doesNotMatch(history, /SYNTHETIC|auth_key|p256dh|endpoint/u);
  } finally {
    await db.close();
  }
});

test("durable Telegram pacing, financial-queue priority and300second retry honor expiry", async () => {
  const owner = "26230000-0000-4000-8000-000000000001",
    db = await isolatedDatabase([owner]);
  try {
    await db.query(
      "select set_config('request.jwt.claim.role','service_role',false)",
    );
    const call = async (name: string, action: string, value: object = {}) =>
      (
        await db.query<{ v: unknown }>(
          `select public.${name}($1,$2,$3::jsonb) v`,
          [owner, action, JSON.stringify(value)],
        )
      ).rows[0].v;
    await call("notification_control", "preferences", {
      enabled: true,
      telegram: true,
      pwa: false,
    });
    const worker = (action: string, value: object = {}) =>
      call("notification_worker", action, value);
    const state = (await worker("state")) as { revision: number };
    const plan = (type: string, minutes = 10) => ({
      key: type + ":paced",
      types: [type],
      revision: state.revision,
      due: new Date().toISOString(),
      expires: new Date(Date.now() + minutes * 60000).toISOString(),
      destinations: ["telegram"],
      destination_types: { telegram: [type] },
    });
    await worker("enqueue", plan("daily"));
    await worker("enqueue", plan("weekly"));
    await db.exec(
      "insert into public.telegram_jobs(bot_id,update_id) values(1,1)",
    );
    assert.equal(await worker("claim"), null);
    await db.exec(
      "update public.telegram_jobs set stage='done',updated_at=clock_timestamp()-interval '3 seconds'",
    );
    const first = (await worker("claim")) as {
      id: string;
      lease_token: string;
    };
    assert.ok(first);
    assert.equal(await worker("claim"), null);
    const digest = ((await worker("context")) as SpendingContext).digest;
    assert.equal(
      await worker("begin", {
        id: first.id,
        token: first.lease_token,
        revision: state.revision,
        digest,
        types: ["daily"],
      }),
      true,
    );
    await worker("finish", {
      id: first.id,
      token: first.lease_token,
      state: "accepted",
    });
    assert.equal(await worker("claim"), null);
    await db.exec(
      "update public.notification_preferences set telegram_not_before=clock_timestamp()-interval '1 second'",
    );
    const second = (await worker("claim")) as {
      id: string;
      lease_token: string;
    };
    assert.ok(second);
    assert.equal(
      await worker("begin", {
        id: second.id,
        token: second.lease_token,
        revision: state.revision,
        digest,
        types: ["weekly"],
      }),
      true,
    );
    await worker("finish", {
      id: second.id,
      token: second.lease_token,
      state: "retry",
      error: "provider_rate_limit",
      retrySeconds: 300,
    });
    const retry = (
      await db.query<{ wait: number; state: string }>(
        "select extract(epoch from next_attempt-clock_timestamp())::float8 wait,state from public.notification_deliveries where id=$1",
        [second.id],
      )
    ).rows[0];
    assert.ok(retry.wait > 299 && retry.wait <= 300);
    assert.equal(retry.state, "queued");
    await db.exec(
      "update public.notification_preferences set telegram_not_before=clock_timestamp()-interval '1 second'",
    );
    assert.equal(await worker("claim"), null);
    await worker("enqueue", plan("abnormal", 2));
    const short = (await worker("claim")) as {
      id: string;
      lease_token: string;
    };
    assert.ok(short);
    await worker("finish", {
      id: short.id,
      token: short.lease_token,
      state: "retry",
      error: "provider_rate_limit",
      retrySeconds: 300,
    });
    assert.equal(
      (
        await db.query<{ state: string }>(
          "select state from public.notification_deliveries where id=$1",
          [short.id],
        )
      ).rows[0].state,
      "expired",
    );
  } finally {
    await db.close();
  }
});
