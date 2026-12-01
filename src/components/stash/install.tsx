"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Download, Smartphone } from "lucide-react";
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
const subscribe = (notify: () => void) => {
  const mode = matchMedia("(display-mode: standalone)");
  mode.addEventListener("change", notify);
  window.addEventListener("appinstalled", notify);
  return () => {
    mode.removeEventListener("change", notify);
    window.removeEventListener("appinstalled", notify);
  };
};
export function InstallStash() {
  const installed = useSyncExternalStore(
      subscribe,
      () => matchMedia("(display-mode: standalone)").matches,
      () => false,
    ),
    event = useRef<InstallEvent | null>(null),
    [available, setAvailable] = useState(false),
    [message, setMessage] = useState("");
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      event.current = e as InstallEvent;
      setAvailable(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  if (installed)
    return (
      <p className="notice">
        <Smartphone size={19} aria-hidden="true" /> Stash is running as an
        installed app.
      </p>
    );
  return (
    <div className="stack">
      {available && (
        <button
          className="primary"
          onClick={async () => {
            if (!event.current) return;
            try {
              await event.current.prompt();
              const choice = await event.current.userChoice;
              setMessage(
                choice.outcome === "accepted"
                  ? "Installation accepted. Your browser will finish installing Stash."
                  : "Installation dismissed. You can install later from your browser menu.",
              );
              event.current = null;
              setAvailable(false);
            } catch {
              setMessage(
                "Use your browser’s Install app or Add to Home Screen menu.",
              );
            }
          }}
        >
          <Download size={18} />
          Install Stash
        </button>
      )}
      <p>
        On Android Chrome, open the browser menu and choose{" "}
        <strong>Install app</strong> or <strong>Add to Home screen</strong>. On
        desktop, use the install icon in the address bar or browser menu. The
        exact wording depends on your browser.
      </p>
      <small>
        Stash is an installable website, not an APK. The installed app needs a
        connection for financial reads and changes.
      </small>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
