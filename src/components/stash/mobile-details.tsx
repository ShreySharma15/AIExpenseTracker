"use client";
import { useState, useSyncExternalStore } from "react";
import { mobileQuery } from "./mobile-query";
const subscribe = (callback: () => void) => {
  const media = matchMedia(mobileQuery);
  media.addEventListener("change", callback);
  window.addEventListener("hashchange", callback);
  return () => {
    media.removeEventListener("change", callback);
    window.removeEventListener("hashchange", callback);
  };
};
/** Keeps the desktop section expanded and its contents mounted on both sizes. */
export function MobileDetails({
  title,
  children,
  anchor,
}: {
  title: string;
  children: React.ReactNode;
  anchor?: string;
}) {
  const mode = useSyncExternalStore(
    subscribe,
    () => (matchMedia(mobileQuery).matches ? location.hash : "wide"),
    () => "wide",
  );
  const wide = mode === "wide";
  const [expanded, setExpanded] = useState<boolean | null>(null);
  return (
    <details
      className="mobile-details"
      open={wide || (expanded ?? Boolean(anchor && mode === `#${anchor}`))}
    >
      <summary
        onClick={(event) => {
          if (!wide) {
            event.preventDefault();
            setExpanded(
              !(expanded ?? Boolean(anchor && mode === `#${anchor}`)),
            );
          }
        }}
      >
        {title}
      </summary>
      {children}
    </details>
  );
}
