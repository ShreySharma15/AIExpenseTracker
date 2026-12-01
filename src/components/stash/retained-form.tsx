"use client";
import { useState, type ReactNode, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useDiscardGuard } from "./use-discard-guard";
export function RetainedForm({
  action,
  children,
  className,
}: {
  action: (form: FormData) => Promise<{ status: string; message: string }>;
  children: ReactNode;
  className?: string;
}) {
  const router = useRouter(),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false),
    [result, setResult] = useState<{ status: string; message: string } | null>(
      null,
    );
  useDiscardGuard(dirty);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const saved = await action(form);
      setResult(saved);
      if (saved.status === "saved") {
        setDirty(false);
        router.refresh();
      }
    } catch {
      setResult({
        status: "error",
        message:
          "Connection interrupted. Your fields are retained. Check the current record before retrying.",
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className={className}
      onSubmit={submit}
      onChange={() => setDirty(true)}
    >
      <fieldset
        disabled={busy || result?.status === "saved"}
        className="retained-fields"
      >
        {children}
      </fieldset>
      {busy && <p role="status">Saving…</p>}
      {result && (
        <p
          className="notice"
          role={result.status === "saved" ? "status" : "alert"}
        >
          {result.message}
        </p>
      )}
      {result?.status === "saved" && (
        <button
          type="button"
          className="text-link"
          onClick={() => window.location.reload()}
        >
          Reload for another change
        </button>
      )}
    </form>
  );
}
