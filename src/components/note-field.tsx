"use client";

import { normalizeNote } from "@/domain/notes";

export function NoteField({ value, wide = false }: { value?: string | null; wide?: boolean }) {
  return <label className={wide ? "col-span-2" : undefined}>Note (optional, up to 500 characters)
    <textarea name="note" defaultValue={value ?? ""} rows={2} onChange={event => {
      try { normalizeNote(event.currentTarget.value); event.currentTarget.setCustomValidity(""); }
      catch { event.currentTarget.setCustomValidity("Use at most 500 characters."); }
    }} />
  </label>;
}
