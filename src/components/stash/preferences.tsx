"use client";

import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { formatPaise } from "@/domain/money";

type Theme = "light" | "dark" | "system";
const Preferences = createContext<{
  hidden: boolean;
  theme: Theme;
  setHidden: (value: boolean) => void;
  setTheme: (value: Theme) => void;
}>({ hidden: true, theme: "light", setHidden: () => {}, setTheme: () => {} });
export const usePreferences = () => useContext(Preferences);
const subscribe = (notify: () => void) => {
  window.addEventListener("stash-preferences", notify);
  return () => window.removeEventListener("stash-preferences", notify);
};
const snapshot = () =>
  `${document.documentElement.dataset.preference || "light"}:${document.documentElement.dataset.privacy === "true"}`;
export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const state = useSyncExternalStore(subscribe, snapshot, () => "light:true");
  const [themeValue, privacy] = state.split(":");
  const theme = themeValue as Theme,
    hidden = privacy === "true";
  useEffect(() => {
    const root = document.documentElement;
    const os = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      root.dataset.theme =
        root.dataset.preference === "system"
          ? os.matches
            ? "dark"
            : "light"
          : root.dataset.preference || "light";
    };
    os.addEventListener("change", apply);
    return () => os.removeEventListener("change", apply);
  }, []);
  function setTheme(value: Theme) {
    document.documentElement.dataset.preference = value;
    document.documentElement.dataset.theme =
      value === "system"
        ? matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : value;
    try {
      localStorage.setItem("stash-theme", value);
    } catch {}
    window.dispatchEvent(new Event("stash-preferences"));
  }
  function setHidden(value: boolean) {
    document.documentElement.dataset.privacy = String(value);
    try {
      localStorage.setItem("stash-privacy", String(value));
    } catch {}
    window.dispatchEvent(new Event("stash-preferences"));
  }
  return (
    <Preferences.Provider value={{ hidden, theme, setHidden, setTheme }}>
      {children}
    </Preferences.Provider>
  );
}

/** Amounts are replaced in the DOM, including accessible text; no blurred secret values. */
export function Money({
  value,
  className = "",
}: {
  value: string | bigint;
  className?: string;
}) {
  const { hidden } = usePreferences();
  const text = hidden ? "••••" : formatPaise(BigInt(value));
  return (
    <span
      className={`money ${className}`}
      data-money=""
      data-long={text.length > 13 ? "true" : undefined}
      aria-label={hidden ? "Amount hidden" : undefined}
    >
      {text}
    </span>
  );
}
export function FinancialText({ children }: { children: string }) {
  const { hidden } = usePreferences();
  return (
    <span aria-label={hidden ? "Financial value hidden" : undefined}>
      {hidden ? "••••" : children}
    </span>
  );
}
