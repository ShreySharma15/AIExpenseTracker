export function Avatar({ name }: { name: string }) {
  const words = name.trim().split(/\s+/u),
    initials = (
      words.length > 1 ? words[0][0] + words.at(-1)![0] : words[0].slice(0, 2)
    ).toLocaleUpperCase();
  let hue = 0;
  for (const c of name) hue = (hue * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span className={`avatar avatar-tone-${hue % 5}`} aria-hidden="true">
      {initials}
    </span>
  );
}
