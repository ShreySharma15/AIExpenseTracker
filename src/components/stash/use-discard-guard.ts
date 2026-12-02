"use client";
import { useEffect } from "react";
const drafts = new Set<symbol>();
export const hasUnsavedChanges = () => drafts.size > 0;
/** Programmatic read navigation has no click/unload event to intercept. */
export const confirmReadNavigation = () => !hasUnsavedChanges() || window.confirm("Discard unsaved changes?");
/** New explicit navigation supersedes any pending debounced query. */
export const announceReadNavigation = () => window.dispatchEvent(new Event("stash-read-navigation"));
let installed = false,
  index = 0,
  restoring = false;
function install() {
  if (installed) return;
  installed = true;
  const push = history.pushState.bind(history),
    replace = history.replaceState.bind(history);
  index =
    typeof history.state?.__stashIndex === "number"
      ? history.state.__stashIndex
      : 0;
  replace({ ...history.state, __stashIndex: index }, "");
  history.pushState = (data, unused, url) => {
    index++;
    push({ ...data, __stashIndex: index }, unused, url);
  };
  history.replaceState = (data, unused, url) =>
    replace({ ...data, __stashIndex: index }, unused, url);
  window.addEventListener("beforeunload", (e) => {
    if (drafts.size) e.preventDefault();
  });
  document.addEventListener(
    "click",
    (e) => {
      if (!drafts.size) return;
      const a =
        e.target instanceof Element
          ? e.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (
        !a ||
        a.target === "_blank" ||
        a.hasAttribute("download") ||
        a.getAttribute("href")?.startsWith("#") ||
        a.href === location.href
      )
        return;
      if (!window.confirm("Discard unsaved changes?")) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  window.addEventListener(
    "popstate",
    (e) => {
      const previous = index;
      index =
        typeof e.state?.__stashIndex === "number"
          ? e.state.__stashIndex
          : index - 1;
      if (typeof e.state?.__stashIndex !== "number")
        replace({ ...history.state, __stashIndex: index }, "");
      if (restoring) {
        restoring = false;
        return;
      }
      if (drafts.size && !window.confirm("Discard unsaved changes?")) {
        e.stopImmediatePropagation();
        restoring = true;
        history.go(previous - index || 1);
      }
    },
    true,
  );
}
/** One shared guard avoids competing restoration events from multiple dirty forms. */
export function useDiscardGuard(dirty: boolean) {
  useEffect(() => {
    install();
    if (!dirty) return;
    const key = Symbol();
    drafts.add(key);
    return () => {
      drafts.delete(key);
    };
  }, [dirty]);
}
