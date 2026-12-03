import https from "node:https";
import dns from "node:dns/promises";
import { syncBuiltinESMExports } from "node:module";
import { mock } from "node:test";
import { notificationConfig } from "../src/server/notifications/config.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import type { request } from "node:https";
import {
  deliverTelegram,
  boundedHttps,
  transportOutcome,
  pushOutcome,
  telegramRetry,
  retryDelay,
} from "../src/server/notifications/transport.ts";
test("mocked transport distinguishes pre-DNS safe retry from post-write uncertainty without any network", async () => {
  const url = new URL("https://fcm.googleapis.com/fcm/send/synthetic");
  let sends = 0;
  const noNetwork = (() => {
    sends++;
    throw Error("No network permitted");
  }) as unknown as typeof request;
  try {
    await boundedHttps(url, Buffer.from("synthetic"), {}, 100, {
      resolve: async () => {
        throw Error("Synthetic DNS outage");
      },
      send: noNetwork,
    });
    assert.fail("Must reject");
  } catch (e) {
    assert.equal(transportOutcome(e).state, "retry");
  }
  assert.equal(sends, 0);
  const send = (() => {
    sends++;
    const req = new EventEmitter() as EventEmitter & { end: () => void };
    req.end = () =>
      queueMicrotask(() =>
        req.emit("error", Error("Synthetic post-write timeout")),
      );
    return req;
  }) as unknown as typeof request;
  try {
    await boundedHttps(url, Buffer.from("synthetic"), {}, 100, {
      resolve: async () => [{ address: "8.8.8.8", family: 4 }],
      send,
    });
    assert.fail("Must reject");
  } catch (e) {
    assert.equal(transportOutcome(e).state, "uncertain");
  }
  assert.equal(sends, 1);
  try {
    await boundedHttps(url, Buffer.from("synthetic"), {}, 100, {
      resolve: async () => [{ address: "127.0.0.1", family: 4 }],
      send: noNetwork,
    });
    assert.fail("Must reject");
  } catch (e) {
    assert.equal(transportOutcome(e).state, "failed");
  }
  assert.equal(sends, 1);
});

test("provider429 Retry-After seconds/HTTP-date and Telegram retry_after are honored without provider calls", () => {
  const now = Date.parse("2026-12-03T12:00:00Z");
  assert.equal(pushOutcome(429, "300", now).retrySeconds, 300);
  assert.equal(
    pushOutcome(429, "Thu, 03 Dec 2026 12:05:00 GMT", now).retrySeconds,
    300,
  );
  assert.equal(
    telegramRetry('{"ok":false,"parameters":{"retry_after":300}}').retrySeconds,
    300,
  );
  assert.equal(telegramRetry("malformed", "120").retrySeconds, 120);
  assert.equal(retryDelay(undefined), 60);
  assert.equal(retryDelay(1000000), 86400);
});

test("misconfigured local mock cannot fall through to real notification transports", () => {
  const keys = [
    "STASH_NOTIFICATIONS_ENABLED",
    "STASH_NOTIFICATIONS_MOCK",
    "NEXT_PUBLIC_APP_URL",
    "NEXT_PUBLIC_SUPABASE_URL",
  ] as const;
  const previous = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  try {
    Object.assign(process.env, {
      STASH_NOTIFICATIONS_ENABLED: "true",
      STASH_NOTIFICATIONS_MOCK: "true",
      NEXT_PUBLIC_APP_URL: "https://example.invalid",
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3101",
    });
    assert.equal(notificationConfig().enabled, false);
    Object.assign(process.env, {
      NEXT_PUBLIC_APP_URL: "http://127.0.0.1:3100",
    });
    assert.equal(notificationConfig().enabled, true);
    assert.equal(notificationConfig().mock, true);
  } finally {
    for (const k of keys)
      if (previous[k] === undefined) delete process.env[k];
      else process.env[k] = previous[k];
  }
});

test("offline Telegram image rejection falls back once; ambiguous post-write failure never sends a duplicate", async () => {
  const oldToken = process.env.TELEGRAM_BOT_TOKEN,
    oldChat = process.env.TELEGRAM_ALLOWED_CHAT_ID;
  const calls: string[] = [];
  let ambiguous = false,
    dnsCalls = 0;
  const fakeRequest = ((
    url: URL,
    _options: unknown,
    callback: (r: unknown) => void,
  ) => {
    calls.push(url.pathname.split("/").at(-1)!);
    const req = new EventEmitter() as EventEmitter & {
      end: () => void;
      destroy: (e: Error) => void;
    };
    req.destroy = (e) => req.emit("error", e);
    req.end = () =>
      queueMicrotask(() => {
        if (ambiguous) {
          req.emit("error", Error("Synthetic ambiguous timeout"));
          return;
        }
        const res = new EventEmitter() as EventEmitter & {
          statusCode: number;
          headers: object;
        };
        res.statusCode = calls.length === 1 ? 400 : 200;
        res.headers = {};
        callback(res);
        res.emit(
          "data",
          Buffer.from(res.statusCode === 200 ? '{"ok":true}' : '{"ok":false}'),
        );
        res.emit("end");
      });
    return req;
  }) as unknown as typeof https.request;
  try {
    process.env.TELEGRAM_BOT_TOKEN = "11:synthetic";
    process.env.TELEGRAM_ALLOWED_CHAT_ID = "42";
    mock.method(https, "request", fakeRequest);
    mock.method(dns, "lookup", async () => {
      dnsCalls++;
      return [{ address: "8.8.8.8", family: 4 }];
    });
    syncBuiltinESMExports();
    assert.equal(
      (
        await deliverTelegram(
          "Generic fictional check-in",
          "https://example.invalid/notification-art/calm-ledger.png",
        )
      ).state,
      "accepted",
    );
    assert.deepEqual(calls, ["sendPhoto", "sendMessage"]);
    assert.equal(dnsCalls, 2);
    calls.length = 0;
    ambiguous = true;
    assert.equal(
      (
        await deliverTelegram(
          "Generic fictional check-in",
          "https://example.invalid/notification-art/calm-ledger.png",
        )
      ).state,
      "uncertain",
    );
    assert.deepEqual(calls, ["sendPhoto"]);
  } finally {
    mock.restoreAll();
    syncBuiltinESMExports();
    if (oldToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
    else process.env.TELEGRAM_BOT_TOKEN = oldToken;
    if (oldChat === undefined) delete process.env.TELEGRAM_ALLOWED_CHAT_ID;
    else process.env.TELEGRAM_ALLOWED_CHAT_ID = oldChat;
  }
});
