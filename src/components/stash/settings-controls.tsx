"use client";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun, Eye, EyeOff } from "lucide-react";
import { usePreferences } from "./preferences";
export function AppearanceControls() {
  const { theme, setTheme, hidden, setHidden } = usePreferences();
  return (
    <div className="stack">
      <div className="appearance-options" aria-label="Appearance">
        {(
          [
            ["light", "Light", Sun],
            ["dark", "Dark", Moon],
            ["system", "System", Monitor],
          ] as const
        ).map(([value, label, Icon]) => (
          <button
            type="button"
            key={value}
            onClick={() => setTheme(value)}
            aria-pressed={theme === value}
          >
            <Icon size={25} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className="privacy-setting">
        <div>
          <strong>Hide financial amounts</strong>
          <p className="muted">
            Masks summaries, lists, charts and accessible amount labels. Editing
            and downloads are intentional exceptions.
          </p>
        </div>
        <button
          className="icon-button"
          aria-label={hidden ? "Show amounts" : "Hide amounts"}
          role="switch"
          aria-checked={hidden}
          onClick={() => setHidden(!hidden)}
        >
          {hidden ? <EyeOff /> : <Eye />}
        </button>
      </div>
      <small>
        Only these appearance preferences are saved on this device. This is
        display privacy, not encryption, and it does not hide Telegram or
        downloaded files.
      </small>
    </div>
  );
}
export function QuotaCountdown({ resetAt }: { resetAt: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const remaining =
    now === null
      ? null
      : Math.max(0, Math.floor((Date.parse(resetAt) - now) / 1000));
  return (
    <span aria-hidden="true">
      {remaining === null
        ? "Countdown available after loading"
        : remaining === 0
          ? "Quota day reset; refresh to load current usage"
          : `Resets in ${Math.floor(remaining / 3600)}h ${Math.floor((remaining % 3600) / 60)}m ${remaining % 60}s`}
    </span>
  );
}
