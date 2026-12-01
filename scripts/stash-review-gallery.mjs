import {
  readdir,
  readFile,
  writeFile,
  mkdir,
  copyFile,
} from "node:fs/promises";

// Generate an ignored, local-only review index from actual captures. No app reads
// or mutations and no production credentials are needed to create the gallery.
const root = "private/phase26/refined";
const artwork = [
  "stash-wordmark.svg",
  "stash-icon.svg",
  "stash-icon-192.png",
  "stash-icon-512.png",
  "stash-maskable-192.png",
  "stash-maskable-512.png",
  "stash-apple-180.png",
  "stash-monochrome.svg",
];
await mkdir(`${root}/artwork`, { recursive: true });
for (const file of artwork)
  await copyFile(`public/${file}`, `${root}/artwork/${file}`);
const brand = `<h2>Actual shipped artwork</h2><p>Original Stash assets from the repository; these are assets, not proof of OS installation or splash appearance.</p><div class="grid">${artwork.map((file) => `<figure><figcaption>${file}</figcaption><a href="artwork/${file}"><img style="height:180px" src="artwork/${file}" alt="${file}"></a></figure>`).join("")}</div>`;
const evidence = JSON.parse(await readFile(`${root}/evidence.json`, "utf8"));
if (evidence.failure)
  throw Error("Refusing to label a failed capture run complete");
const files = (await readdir(root))
  .filter((name) => name.endsWith(".png"))
  .sort();
const escape = (value) =>
  value.replace(
    /[&<>"']/gu,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const manifest = {
  generated: new Date().toISOString(),
  captureRun: evidence.at,
  scope:
    "Actual isolated synthetic Stash preview; screen captures are not mockups. Supplemental state captures have their own evidence timestamps. No production acceptance or physical-device certification.",
  screens: files,
  artwork,
  recording: "recordings/glass-privacy-theme.webm",
  evidence: [
    "evidence.json",
    "state-evidence.json",
    "pwa-state-evidence.json",
    "mobile-performance.json",
  ],
};
await writeFile(
  `${root}/gallery-manifest.json`,
  JSON.stringify(manifest, null, 2),
);
await writeFile(
  `${root}/index.html`,
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stash — actual local review</title><style>body{margin:24px;background:#eef3fa;color:#132845;font:16px system-ui}h1{color:#154eda}p{max-width:900px;line-height:1.6}a{color:#124dc7}nav{display:flex;gap:18px;flex-wrap:wrap;margin:20px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}figure{margin:0;background:white;border-radius:18px;padding:16px;box-shadow:0 8px 24px #16386c12}figcaption{margin-bottom:12px;overflow-wrap:anywhere}img{width:100%;height:460px;object-fit:contain;object-position:top}video{max-width:100%;width:760px;border-radius:16px}</style><h1>Stash — implemented application</h1><p>${escape(manifest.scope)}</p><p>Live synthetic preview: <a href="http://127.0.0.1:3101/session">open Stash</a>. Refreshing this fixture discards only disposable local data. Main capture: ${escape(evidence.at)}. Click a screenshot to inspect its full resolution.</p><nav>${manifest.evidence.map((file) => `<a href="${file}">${escape(file)}</a>`).join("")}<a href="gallery-manifest.json">capture manifest</a></nav>${brand}<h2>Actual interaction recording</h2><p>Glass selection, chart modes, privacy and theme. Installation on a physical device, real screen-reader use and owner approval remain manual checks.</p><video controls preload="metadata" src="${manifest.recording}"></video><h2>${files.length} actual screen captures</h2><div class="grid">${files.map((file) => `<figure><figcaption>${escape(file.replace(".png", "").replaceAll("-", " "))}</figcaption><a href="${file}"><img loading="lazy" src="${file}" alt="Actual Stash ${escape(file.replace(".png", "").replaceAll("-", " "))}"></a></figure>`).join("")}</div></html>`,
);
console.log(
  `Local review gallery generated: ${root}/index.html (${files.length} captures)`,
);
