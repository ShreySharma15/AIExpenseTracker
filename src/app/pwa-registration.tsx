"use client";

import { useEffect, useRef, useState } from "react";

export function PwaRegistration() {
  const [waiting, setWaiting] = useState<ServiceWorkerRegistration | null>(
      null,
    ),
    reload = useRef(false),
    [error, setError] = useState("");
  useEffect(() => {
    let disposed = false;
    const changed = () => {
      if (reload.current) window.location.reload();
    };
    navigator.serviceWorker?.addEventListener("controllerchange", changed);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((registration) => {
          if (disposed) return;
          if (registration.waiting) setWaiting(registration);
          registration.addEventListener("updatefound", () => {
            const worker = registration.installing;
            worker?.addEventListener("statechange", () => {
              if (
                !disposed &&
                worker.state === "installed" &&
                navigator.serviceWorker.controller
              )
                setWaiting(registration);
            });
          });
        })
        .catch(() => {
          if (!disposed)
            setError(
              "Offline support is unavailable in this browser. The connected app still works.",
            );
        });
    }
    return () => {
      disposed = true;
      navigator.serviceWorker?.removeEventListener("controllerchange", changed);
    };
  }, []);
  return waiting ? (
    <aside className="pwa-update" role="status">
      <strong>A Stash update is ready</strong>
      <p>Save or cancel any draft before reloading.</p>
      <button
        className="primary"
        onClick={() => {
          if (
            !window.confirm(
              "Reload Stash now? Unsaved form input will be lost.",
            )
          )
            return;
          reload.current = true;
          waiting.waiting?.postMessage({ type: "SKIP_WAITING" });
        }}
      >
        Reload to update
      </button>
      <button className="secondary" onClick={() => setWaiting(null)}>
        Later
      </button>
    </aside>
  ) : error ? (
    <aside className="pwa-support-note" role="status">
      {error}
    </aside>
  ) : null;
}
