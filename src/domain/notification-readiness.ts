import {
  notificationPreferences,
  type NotificationPreferences,
} from "./notifications.ts";

export function notificationTestReadiness(
  draft: NotificationPreferences,
  data: {
    preferences: unknown;
    mock: boolean;
    devices: { active: boolean; current: boolean }[];
  },
  permission: string,
) {
  const saved = notificationPreferences.parse(data.preferences);
  if (JSON.stringify(draft) !== JSON.stringify(saved))
    return {
      ready: false,
      message:
        "Unsaved changes. Save notification settings before sending a test.",
    };
  if (!saved.enabled)
    return {
      ready: false,
      message:
        "Enable smart notifications and save your settings first. Browser permission alone does not enable delivery.",
    };
  if (
    saved.telegram ||
    (saved.pwa &&
      data.devices.some(
        (d) =>
          d.active && (!d.current || data.mock || permission === "granted"),
      ))
  )
    return {
      ready: true,
      message: "Ready to test your saved delivery channels.",
    };
  return {
    ready: false,
    message: saved.pwa
      ? "Enable / renew on this device to register it before sending a test. Permission alone is not registration."
      : "Choose a delivery channel and save your settings before sending a test.",
  };
}
