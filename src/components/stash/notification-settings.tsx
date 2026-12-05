"use client";
import { useCallback, useEffect, useState } from "react";
import {
  notificationPreferences,
  type NotificationPreferences,
} from "@/domain/notifications";
import { notificationTestReadiness } from "@/domain/notification-readiness";
type Data = {
  previews: { type: string; body: string; image?: string; url: string }[];
  preferences: unknown;
  publicKey: string | null;
  pushReady: boolean;
  mock: boolean;
  devices: {
    id: string;
    label: string;
    active: boolean;
    current: boolean;
    updated_at: string;
  }[];
  history: {
    id: string;
    types: string[];
    channel: string;
    state: string;
    attempts: number;
    error_code: string | null;
    next_attempt: string;
    created_at: string;
  }[];
};
async function post(action: string, value: object = {}) {
  const r = await fetch("/api/notifications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...value }),
  });
  const body = await r.json();
  if (!r.ok) throw Error(body.error ?? "Notification request failed.");
  return body;
}
export function NotificationSettings() {
  const [data, setData] = useState<Data | null>(null),
    [p, setP] = useState(notificationPreferences.parse({})),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [permission, setPermission] = useState("checking"),
    [label, setLabel] = useState("This browser");
  const load = useCallback(async (resetPreferences = false) => {
    const r = await fetch("/api/notifications", { cache: "no-store" }),
      body = await r.json();
    if (!r.ok) throw Error(body.error);
    setData(body);
    if (resetPreferences) setP(notificationPreferences.parse(body.preferences));
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => {
      void load(true).catch((e) => setError(e.message));
      setPermission(
        !("Notification" in window) ? "unsupported" : Notification.permission,
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);
  useEffect(() => {
    const check = () => {
      if ("Notification" in window && Notification.permission === "denied") {
        setPermission("denied");
        void post("revoke").catch(() => {});
      }
    };
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, []);
  const change = <K extends keyof NotificationPreferences>(
    key: K,
    value: NotificationPreferences[K],
  ) => setP((old) => ({ ...old, [key]: value }));
  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      await load();
      setMessage(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }
  async function register() {
    if (data?.mock) {
      await post("simulate-device", { label: "SIMULATED · " + label });
      return;
    }
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    )
      throw Error("Web Push is unsupported in this browser.");
    const allowed = await Notification.requestPermission();
    setPermission(allowed);
    if (allowed !== "granted")
      throw Error(
        "Permission was not granted. You can keep Telegram enabled separately.",
      );
    const registration = await navigator.serviceWorker.ready;
    let sub = await registration.pushManager.getSubscription();
    if (sub) {
      const key = BufferlessKey(data!.publicKey!);
      const current = sub.options.applicationServerKey;
      if (
        current &&
        Array.from(new Uint8Array(current)).join() !== Array.from(key).join()
      ) {
        await sub.unsubscribe();
        sub = null;
      }
    }
    sub ??= await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: BufferlessKey(data!.publicKey!),
    });
    await post("register", { label, subscription: sub.toJSON() });
  }
  const bool = (key: keyof NotificationPreferences, text: string) => (
    <label className="notification-toggle">
      <input
        type="checkbox"
        checked={p[key] === true}
        onChange={(e) => change(key, e.target.checked as never)}
      />
      {text}
    </label>
  );
  const clock = (
    key: "daily_time" | "weekly_time" | "quiet_start" | "quiet_end",
    text: string,
  ) => (
    <label>
      {text}
      <input
        type="time"
        value={p[key]}
        onChange={(e) => change(key, e.target.value)}
        required
      />
    </label>
  );
  const channels = (
    key: "daily_channel" | "weekly_channel" | "abnormal_channel",
  ) => (
    <label>
      Delivery
      <select
        value={p[key]}
        onChange={(e) => change(key, e.target.value as never)}
      >
        {["inherit", "pwa", "telegram", "both", "off"].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  const test = data ? notificationTestReadiness(p, data, permission) : null;
  return (
    <div className="stack notification-settings">
      <header>
        <h1>Smart notifications</h1>
        <p className="muted">
          Deterministic check-ins. No AI requests, payments or device-tracking
          analytics.
        </p>
      </header>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      {!data && !error && (
        <section className="card" role="status" aria-busy="true">
          <span className="skeleton" />
          Loading notification settings…
        </section>
      )}
      {data && (
        <>
          {data.mock && (
            <section className="card stack">
              <h2>Isolated message previews</h2>
              <p className="notice">
                Fictional local ledger · simulated providers only. These
                previews show the opt-in detailed text; your saved privacy
                setting controls queued payloads.
              </p>
              {data.previews?.map((v) => (
                <article key={v.type} className="notification-history">
                  <strong>{v.type}</strong>
                  <p>{v.body}</p>
                  {v.image && <a href={v.image}>View original Stash artwork</a>}
                </article>
              ))}
              <div className="button-row">
                {["daily", "weekly", "abnormal", "combined"].map((type) => (
                  <button
                    type="button"
                    className="secondary"
                    key={type}
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => post("simulate-event", { type }),
                        "Simulated " +
                          type +
                          " processed; inspect history. One logical event per period is still enforced.",
                      )
                    }
                  >
                    Simulate {type}
                  </button>
                ))}
              </div>
            </section>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(
                () =>
                  post("preferences", {
                    value: notificationPreferences.parse(p),
                  }),
                "Settings saved. Queued messages will respect your current choices.",
              );
            }}
            className="stack"
          >
            <section className="card stack">
              <h2>Your channels</h2>
              {data.mock && (
                <p className="notice">
                  ISOLATED SIMULATION — no device or Telegram messages are sent.
                </p>
              )}
              {bool("enabled", "Enable smart notifications")}
              {bool("pwa", "PWA / browser notifications")}
              {bool("telegram", "Telegram notifications (separate opt-in)")}
              <small>
                Turning these on does not grant browser permission. Telegram
                uses only your existing authorized bot/chat.
              </small>
            </section>
            <section className="card stack">
              <h2>Check-ins · India time</h2>
              {bool("daily", "Daily reminder — even if you logged expenses")}
              {clock("daily_time", "Daily time")}
              {channels("daily_channel")}
              {bool("weekly", "Weekly spending summary")}
              {clock("weekly_time", "Weekly time")}
              <label>
                Weekly day
                <select
                  value={p.weekly_day}
                  onChange={(e) => change("weekly_day", Number(e.target.value))}
                >
                  {[
                    "Sunday",
                    "Monday",
                    "Tuesday",
                    "Wednesday",
                    "Thursday",
                    "Friday",
                    "Saturday",
                  ].map((d, i) => (
                    <option value={i} key={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              {channels("weekly_channel")}
              <small>
                Same-time daily and weekly check-ins combine per shared
                destination. Weekly total is Monday through generation time; the
                percentage uses matching completed weekdays.
              </small>
            </section>
            <section className="card stack">
              <h2>Unusual spending</h2>
              {bool("abnormal", "Enable abnormal-spending check-ins")}
              <small>
                Personal spending plus your own shared share; loans and
                settlements excluded. Quiet-time anomalies are suppressed.
              </small>
              <details>
                <summary>Sensitivity &amp; cold start</summary>
                <div className="stack">
                  <label>
                    Multiplier
                    <input
                      type="number"
                      min="1"
                      max="10"
                      step="0.1"
                      value={p.multiplier_tenths / 10}
                      onChange={(e) =>
                        change(
                          "multiplier_tenths",
                          Math.round(Number(e.target.value) * 10),
                        )
                      }
                    />
                  </label>
                  <label>
                    Minimum amount (paise)
                    <input
                      inputMode="numeric"
                      value={p.minimum_paise}
                      onChange={(e) => change("minimum_paise", e.target.value)}
                    />
                  </label>
                  <label>
                    Completed calendar days
                    <input
                      type="number"
                      min="14"
                      max="90"
                      value={p.baseline_days}
                      onChange={(e) =>
                        change("baseline_days", Number(e.target.value))
                      }
                    />
                  </label>
                  <label>
                    Minimum observed days
                    <input
                      type="number"
                      min="7"
                      max={p.baseline_days}
                      value={p.minimum_days}
                      onChange={(e) =>
                        change("minimum_days", Number(e.target.value))
                      }
                    />
                  </label>
                  {bool(
                    "cold_start",
                    "Use a fixed threshold before enough history exists",
                  )}
                  <label>
                    Cold-start threshold (paise)
                    <input
                      inputMode="numeric"
                      value={p.cold_start_paise}
                      onChange={(e) =>
                        change("cold_start_paise", e.target.value)
                      }
                    />
                  </label>
                  {channels("abnormal_channel")}
                </div>
              </details>
            </section>
            <section className="card stack">
              <h2>Personality &amp; privacy</h2>
              <label>
                Message style
                <select
                  value={p.personality}
                  onChange={(e) =>
                    change("personality", e.target.value as never)
                  }
                >
                  {["normal", "funny", "savage", "mixed"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              {bool("images", "Occasional original meme images")}
              <label>
                Image frequency (%)
                <input
                  type="number"
                  min="0"
                  max="25"
                  value={p.image_percent}
                  onChange={(e) =>
                    change("image_percent", Number(e.target.value))
                  }
                />
              </label>
              {bool(
                "financial_details",
                "Include financial details in provider payloads",
              )}
              <small>
                Off by default: amounts, categories, descriptions and counts
                stay out of lockscreen payloads. Your operating system controls
                what it displays.
              </small>
              <details>
                <summary>Quiet hours</summary>
                <div className="stack">
                  {bool("quiet", "Suppress abnormal alerts during quiet hours")}
                  {clock("quiet_start", "Quiet from")}
                  {clock("quiet_end", "Quiet until")}
                  <small>
                    Explicitly chosen daily/weekly times and explicit test
                    messages are allowed.
                  </small>
                </div>
              </details>
            </section>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "Saving…" : "Save notification settings"}
            </button>
          </form>
          <section className="card stack">
            <h2>Devices &amp; permission</h2>
            <p>
              Browser permission:{" "}
              {data.mock ? "simulated (no permission requested)" : permission}
            </p>
            <label>
              Device label
              <input
                maxLength={60}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </label>
            <button
              className="secondary"
              disabled={busy || !data.pushReady}
              onClick={() =>
                void run(
                  register,
                  data.mock
                    ? "Simulated device registered."
                    : "This device registered.",
                )
              }
            >
              {data.mock
                ? "Register simulated device"
                : "Enable / renew on this device"}
            </button>
            {!data.pushReady && (
              <p>
                Push keys are not configured. Telegram can be enabled
                separately.
              </p>
            )}
            {data.devices.map((d) => (
              <div
                key={d.id}
                className="notification-device"
                data-current={d.current ? "true" : "false"}
              >
                <span>
                  <strong>{d.label}</strong>
                  <small>
                    {d.active ? "Active" : "Revoked"}
                    {d.current ? " · This browser" : ""}
                  </small>
                </span>
                <button
                  className="secondary"
                  disabled={busy || !d.active}
                  onClick={() =>
                    void run(async () => {
                      await post("revoke", { id: d.id });
                      if ("serviceWorker" in navigator) {
                        const reg =
                          await navigator.serviceWorker.getRegistration();
                        const sub = await reg?.pushManager.getSubscription();
                        if (sub && d.current) await sub.unsubscribe();
                      }
                    }, "Device revoked. Already accepted notifications cannot be recalled.")
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              className="secondary"
              disabled={busy || !test?.ready}
              aria-describedby="notification-test-readiness"
              onClick={() =>
                void run(
                  () => post("test"),
                  data.mock
                    ? "Simulated test queued. Local worker must process it; no real sends."
                    : "Test queued for the next recovery run. It bypasses quiet hours.",
                )
              }
            >
              Send explicit test
            </button>
            <p id="notification-test-readiness" className="muted">
              {test?.message}
            </p>
            <small>
              Maximum 1/minute, 3/hour, 5/24 hours across all tabs. OS/network
              delivery is not guaranteed.
            </small>
          </section>
          <section className="card stack">
            <h2>Recent delivery history</h2>
            <p className="muted">
              {data.mock ? "SIMULATED provider outcomes. " : ""}Provider
              accepted does not mean seen. Uncertain messages are not blindly
              retried.
            </p>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => void run(load, "History refreshed.")}
            >
              Refresh history
            </button>
            {!data.history.length ? (
              <p>No deliveries yet.</p>
            ) : (
              data.history.map((h) => (
                <article key={h.id} className="notification-history">
                  <strong>
                    {h.types.join(" + ")} · {h.channel}
                  </strong>
                  <span>
                    {h.state === "accepted" ? "Provider accepted" : h.state} ·{" "}
                    {h.attempts} attempt(s)
                  </span>
                  <small>
                    {new Date(h.created_at).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    })}{" "}
                    IST {h.error_code ? "· " + h.error_code : ""}
                    {h.state === "queued" && h.attempts > 0
                      ? " · next attempt " +
                        new Date(h.next_attempt).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        }) +
                        " IST"
                      : ""}
                  </small>
                </article>
              ))
            )}
          </section>
        </>
      )}
    </div>
  );
}
function BufferlessKey(key: string) {
  const decoded = atob(key.replace(/-/gu, "+").replace(/_/gu, "/"));
  return Uint8Array.from(decoded, (c) => c.charCodeAt(0));
}
