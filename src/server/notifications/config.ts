import "server-only";
export function notificationConfig() {
  const enabled = process.env.STASH_NOTIFICATIONS_ENABLED === "true";
  const mock =
    process.env.STASH_NOTIFICATIONS_MOCK === "true" &&
    process.env.NEXT_PUBLIC_APP_URL === "http://127.0.0.1:3100" &&
    process.env.NEXT_PUBLIC_SUPABASE_URL === "http://127.0.0.1:3101";
  const pushReady = !!(
    process.env.VAPID_PUBLIC_KEY &&
    process.env.VAPID_PRIVATE_KEY &&
    process.env.VAPID_KEY_VERSION &&
    process.env.VAPID_SUBJECT
  );
  return {
    // A misconfigured mock environment must never fall through to real sends.
    enabled:
      enabled && (process.env.STASH_NOTIFICATIONS_MOCK !== "true" || mock),
    mock,
    pushReady,
    keyVersion: process.env.VAPID_KEY_VERSION || "unconfigured",
    publicKey: process.env.VAPID_PUBLIC_KEY ?? null,
  };
}
