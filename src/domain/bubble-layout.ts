import { ratio, type CategoryTotal } from "./stash.ts";
/** Display geometry only. A single scale preserves every represented circle's area ratio. */
export function bubbleLayout(categories: CategoryTotal[], total: string) {
  const eligible = categories
    .filter(
      (c) =>
        BigInt(c.personal_paise) > 0n &&
        ratio(c.personal_paise, total, 10n ** 30n) >= 0.012,
    )
    .slice(0, 6);
  if (!eligible.length) return { width: 320, height: 220, circles: [] };
  const max = BigInt(eligible[0].personal_paise),
    circles: { category: CategoryTotal; x: number; y: number; r: number }[] =
      [];
  for (const category of eligible) {
    const r = 110 * Math.sqrt(ratio(category.personal_paise, max, 10n ** 30n));
    if (!circles.length) {
      circles.push({ category, x: 0, y: 0, r });
      continue;
    }
    let best: { x: number; y: number; score: number } | undefined;
    for (const anchor of circles)
      for (let step = 0; step < 180; step++) {
        const angle = (step * Math.PI) / 90,
          x = anchor.x + (anchor.r + r + 7) * Math.cos(angle),
          y = anchor.y + (anchor.r + r + 7) * Math.sin(angle);
        if (circles.some((c) => Math.hypot(c.x - x, c.y - y) < c.r + r + 6.99))
          continue;
        const all = [...circles, { x, y, r }],
          left = Math.min(...all.map((c) => c.x - c.r)),
          right = Math.max(...all.map((c) => c.x + c.r)),
          top = Math.min(...all.map((c) => c.y - c.r)),
          bottom = Math.max(...all.map((c) => c.y + c.r)),
          w = right - left,
          h = bottom - top;
        const score =
          w * h * (1 + Math.abs(Math.log(w / h / 1.32)) * 0.7) +
          (Math.abs(x) + Math.abs(y)) * 0.5;
        if (!best || score < best.score) best = { x, y, score };
      }
    if (best) circles.push({ category, x: best.x, y: best.y, r });
  }
  const pad = 15,
    left = Math.min(...circles.map((c) => c.x - c.r)) - pad,
    top = Math.min(...circles.map((c) => c.y - c.r)) - pad;
  return {
    width: Math.max(...circles.map((c) => c.x + c.r)) - left + pad,
    height: Math.max(...circles.map((c) => c.y + c.r)) - top + pad,
    circles: circles.map((c) => ({ ...c, x: c.x - left, y: c.y - top })),
  };
}
