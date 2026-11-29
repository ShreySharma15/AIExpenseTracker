export const noteLimit = 500;

export function normalizeNote(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") throw new Error("Enter a text note.");
  const note = value.trim();
  if ([...note].length > noteLimit || /\u0000/u.test(note)) throw new Error("Notes must have at most 500 characters and no null character.");
  return note || null;
}

/** Separators only have meaning outside quoted notes. Keep escapes until note decoding. */
export function splitOutsideQuotes(text: string, separator: (character: string) => boolean) {
  const parts: string[] = [];
  let start = 0, quoted = false, escaped = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (escaped) {
      if (c !== '"' && c !== "\\") throw new Error("Inside quoted notes, escape only quotes or backslashes.");
      escaped = false;
    } else if (quoted && c === "\\") escaped = true;
    else if (c === '"') quoted = !quoted;
    else if (!quoted && separator(c)) { parts.push(text.slice(start, i)); start = i + 1; }
  }
  if (quoted || escaped) throw new Error("Close the quoted note and check its escapes.");
  parts.push(text.slice(start));
  return parts;
}

export function extractNote(text: string): { financial: string; note: string | null } {
  let quoted = false, escaped = false, pipes = 0;
  let delimiter = -1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (escaped) { escaped = false; continue; }
    if (quoted && c === "\\") { escaped = true; continue; }
    if (c === '"') quoted = !quoted;
    if (!quoted && c === "|") pipes++;
    // A colon in legacy coverage (the third pipe field) remains coverage text.
    if (!quoted && c === ":" && pipes < 2) { delimiter = i; break; }
  }
  if (delimiter < 0) return { financial: text.trim(), note: null };
  const raw = text.slice(delimiter + 1).trim();
  let note = raw;
  if (raw.startsWith('"')) {
    if (!raw.endsWith('"') || raw.length < 2) throw new Error("Close the quoted note.");
    // JSON string syntax supplies exactly the two supported escape sequences.
    if (raw.replace(/\\["\\]/gu, "").includes("\\")) throw new Error("Use only escaped quotes or backslashes in notes.");
    try { note = JSON.parse(raw.replace(/\r/gu, "\\r").replace(/\n/gu, "\\n").replace(/\t/gu, "\\t")); }
    catch { throw new Error("Check the quoted note."); }
  } else if (raw.includes('"')) throw new Error("Quote the entire note when using quotes.");
  return { financial: text.slice(0, delimiter).trim(), note: normalizeNote(note) };
}
