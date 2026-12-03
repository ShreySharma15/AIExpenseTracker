"use client";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { signOutForStash } from "@/app/login/actions";
export function Logout() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div>
      <button
        type="button"
        className="secondary logout-button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            try {const registration=await navigator.serviceWorker?.getRegistration();await (await registration?.pushManager?.getSubscription())?.unsubscribe();}catch{/* Server-side revocation still runs. */}
            await signOutForStash();
            window.location.replace("/login");
          } catch {
            setBusy(false);
            setError(
              "Could not finish signing out. Check the connection and try again.",
            );
          }
        }}
      >
        <LogOut size={19} />
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
