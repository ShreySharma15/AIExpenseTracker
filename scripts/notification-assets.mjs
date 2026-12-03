// Original Stash artwork: no third-party images, scraping, hotlinks or AI calls.
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
const items = [
  ["tiny-checkin", "TINY CHECK-IN", "CLEARER TOMORROW", "#b9eee0"],
  ["receipt-detective", "LESS RECEIPT MYSTERY", "MORE EVENING", "#ffc8b9"],
  ["calm-ledger", "CALM LEDGER", "CLEAR HEAD", "#b8d9ff"],
  ["weekly-plot", "THE WEEKLY PLOT", "NOW WITH NUMBERS", "#ddd1ff"],
];
await mkdir("public/notification-art", { recursive: true });
for (const [name, title, subtitle, color] of items) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240"><rect width="480" height="240" rx="24" fill="${color}"/><circle cx="415" cy="40" r="90" fill="#fff" opacity=".35"/><path d="M39 48h66v80H39z" fill="#fff"/><path d="M53 65h37M53 80h30M53 95h34" stroke="#18394b" stroke-width="5" stroke-linecap="round"/><circle cx="92" cy="116" r="23" fill="#18394b"/><path d="m82 116 7 7 13-15" fill="none" stroke="#b9eee0" stroke-width="5"/><g font-family="Arial,sans-serif" fill="#18394b"><text x="136" y="78" font-size="19" font-weight="700">STASH</text><text x="38" y="178" font-size="23" font-weight="700">${title}</text><text x="39" y="207" font-size="16">${subtitle}</text></g></svg>`;
  await writeFile("public/notification-art/" + name + ".svg", svg);
  const png = await sharp(Buffer.from(svg))
    .png({ palette: true, quality: 85 })
    .toBuffer();
  if (png.length > 20480) throw Error("Asset budget exceeded");
  await writeFile("public/notification-art/" + name + ".png", png);
  console.log(name + ": " + png.length + " bytes");
}
