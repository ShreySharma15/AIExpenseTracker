import test from "node:test";
import assert from "node:assert/strict";
import { notificationRequest } from "../src/server/notifications/request.ts";
import { notificationPreferences } from "../src/domain/notifications.ts";
import { notificationTestReadiness } from "../src/domain/notification-readiness.ts";

const site = "https://stash.example.test";
function request(
  origin: string | null = site,
  contentType: string | null = "application/json",
  extra: Record<string, string> = {},
  url = site + "/api/notifications",
) {
  return new Request(url, {
    method: "POST",
    body: "{}",
    headers: {
      ...(origin === null ? {} : { Origin: origin }),
      ...(contentType === null ? {} : { "Content-Type": contentType }),
      ...extra,
    },
  });
}
test("production Origin regression: localhost configuration rejects the PWA; corrected canonical origin accepts it without a bypass", () => {
  assert.equal(
    notificationRequest(request(), "http://localhost:3000").ok,
    false,
  );
  // Even the incorrectly configured localhost must not authorize a foreign
  // Origin against the production HTTP authority.
  assert.equal(
    notificationRequest(
      request("http://localhost:3000"),
      "http://localhost:3000",
    ).ok,
    false,
  );
  assert.deepEqual(notificationRequest(request(), site + "/"), {
    ok: true,
    origin: site,
  });
});
test("notification JSON accepts valid media-type parameters/case only; Origin, scheme and port remain exact", () => {
  for (const type of [
    "application/json",
    "application/json; charset=utf-8",
    "Application/JSON ; Charset=UTF-8",
  ])
    assert.equal(notificationRequest(request(site, type), site).ok, true);
  for (const type of [
    null,
    "text/plain",
    "application/jsonp",
    "application/ld+json",
    "application/json, text/plain",
    "multipart/form-data",
  ])
    assert.equal(notificationRequest(request(site, type), site).ok, false);
  for (const origin of [
    null,
    "null",
    "https://evil.example.test",
    "http://stash.example.test",
    site + ":444",
    site + "/",
    site + ", https://evil.example.test",
  ])
    assert.equal(notificationRequest(request(origin), site).ok, false);
});
test("Host is checked against the pinned canonical origin; forwarded headers/Referer/fetch metadata cannot authorize mutations", () => {
  assert.equal(
    notificationRequest(
      request(site, "application/json", { host: "stash.example.test:443" }),
      site,
    ).ok,
    true,
  );
  assert.equal(
    notificationRequest(
      request(
        site,
        "application/json",
        { host: "stash.example.test" },
        "https://internal.example.test/api/notifications",
      ),
      site,
    ).ok,
    true,
  );
  for (const host of [
    "evil.example.test",
    "stash.example.test,evil.example.test",
    "stash.example.test@example.test",
    "stash.example.test/path",
  ])
    assert.equal(
      notificationRequest(request(site, "application/json", { host }), site).ok,
      false,
    );
  assert.equal(
    notificationRequest(
      request("https://evil.example.test", "application/json", {
        host: "stash.example.test",
        "x-forwarded-host": "evil.example.test",
        "sec-fetch-site": "same-origin",
        referer: site,
      }),
      site,
    ).ok,
    false,
  );
  assert.equal(
    notificationRequest(
      request(null, "application/json", {
        host: "stash.example.test",
        "x-forwarded-host": "stash.example.test",
        "sec-fetch-site": "same-origin",
        referer: site,
      }),
      site,
    ).ok,
    false,
  );
});
test("invalid canonical origin configuration fails closed rather than enabling an Origin fallback", () => {
  for (const configured of [
    undefined,
    "",
    "not a URL",
    "ftp://stash.example.test",
    "https://user:password@example.test",
    "null",
  ])
    assert.equal(notificationRequest(request(), configured).status, 503);
});
test("explicit test requires saved consent and an eligible destination; unsaved master/privacy edits, permission alone and revoked devices do not suffice", () => {
  const defaults = notificationPreferences.parse({}),
    enabled = notificationPreferences.parse({ enabled: true });
  const data = {
    preferences: {},
    mock: false,
    devices: [] as { active: boolean; current: boolean }[],
  };
  assert.equal(
    notificationTestReadiness(defaults, data, "granted").ready,
    false,
  );
  assert.equal(
    notificationTestReadiness(enabled, data, "granted").ready,
    false,
  );
  data.preferences = enabled;
  assert.equal(
    notificationTestReadiness(enabled, data, "granted").ready,
    false,
  );
  data.devices = [{ active: true, current: true }];
  assert.equal(notificationTestReadiness(enabled, data, "granted").ready, true);
  for (const permission of ["default", "denied", "unsupported", "checking"])
    assert.equal(
      notificationTestReadiness(enabled, data, permission).ready,
      false,
    );
  assert.equal(
    notificationTestReadiness({ ...enabled, enabled: false }, data, "granted")
      .ready,
    false,
  );
  assert.equal(
    notificationTestReadiness(
      { ...enabled, financial_details: true },
      data,
      "granted",
    ).ready,
    false,
  );
  data.devices[0].active = false;
  assert.equal(
    notificationTestReadiness(enabled, data, "granted").ready,
    false,
  );
  const telegram = notificationPreferences.parse({
    enabled: true,
    pwa: false,
    telegram: true,
  });
  assert.equal(
    notificationTestReadiness(
      telegram,
      { ...data, preferences: telegram },
      "unsupported",
    ).ready,
    true,
  );
  assert.equal(
    notificationTestReadiness(
      enabled,
      { ...data, mock: true, devices: [{ active: true, current: true }] },
      "unsupported",
    ).ready,
    true,
  );
  assert.equal(
    notificationTestReadiness(
      enabled,
      { ...data, devices: [{ active: true, current: false }] },
      "denied",
    ).ready,
    true,
  );
});
