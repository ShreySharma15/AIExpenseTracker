"use client";
import { useSyncExternalStore, type ReactNode } from "react";
import {
  DestinationSkeleton,
  destinationHeading,
} from "./destination-skeleton";
type Pending = { id: string; href: string } | null;
let pending: Pending = null;
const listeners = new Set<() => void>();
function publish() {
  for (const fn of listeners) fn();
}
export function startDestination(id: string, href: string) {
  const url = new URL(href, location.origin);
  if (
    url.origin !== location.origin ||
    url.hash ||
    ![
      "/",
      "/people",
      "/transactions",
      "/insights",
      "/categories",
      "/reports",
      "/settings",
      "/notifications",
    ].includes(url.pathname)
  )
    return;
  pending = { id, href: url.pathname + url.search };
  publish();
}
export function endDestination(id: string) {
  if (pending?.id === id) {
    pending = null;
    publish();
  }
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export function NavigationPending({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(
    subscribe,
    () => pending,
    () => null,
  );
  return (
    <div aria-busy={state ? true : undefined}>
      <div hidden={!!state}>{children}</div>
      {state && (
        <DestinationSkeleton heading={destinationHeading(state.href)} opening />
      )}
    </div>
  );
}
