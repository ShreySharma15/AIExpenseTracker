"use client";
import { useEffect } from "react";
import { mobileQuery } from "./mobile-query";

/** Locks only the background, never the sheet's own scroll area. No draft storage. */
export function DialogViewport() {
  useEffect(() => {
    const root = document.documentElement;
    const mobile = matchMedia(mobileQuery);
    let locked = false,
      scroll = 0;
    const sync = () => {
      const viewport = window.visualViewport;
      root.style.setProperty(
        "--stash-visible-height",
        `${viewport?.height ?? innerHeight}px`,
      );
      root.style.setProperty(
        "--stash-keyboard-offset",
        `${Math.max(0, innerHeight - (viewport?.height ?? innerHeight) - (viewport?.offsetTop ?? 0))}px`,
      );
      const open = Boolean(document.querySelector("dialog[open]"));
      const lock = mobile.matches && open;
      if (lock && !locked) {
        scroll = window.scrollY;
        root.style.setProperty("--stash-page-offset", `${-scroll}px`);
      }
      root.toggleAttribute("data-stash-modal", open);
      root.toggleAttribute("data-stash-scroll-lock", lock);
      if (locked && !lock)
        window.scrollTo({ top: scroll, behavior: "instant" });
      locked = lock;
    };
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
      childList: true,
    });
    window.visualViewport?.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    mobile.addEventListener("change", sync);
    sync();
    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      mobile.removeEventListener("change", sync);
      root.removeAttribute("data-stash-modal");
      root.removeAttribute("data-stash-scroll-lock");
      if (locked) window.scrollTo({ top: scroll, behavior: "instant" });
    };
  }, []);
  return null;
}
