import {
  mkdir,
  readdir,
  readFile,
  writeFile,
  copyFile,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
const root = "private/phase26/mobile-refinement",
  after = JSON.parse(await readFile(root + "/after/evidence.json", "utf8")),
  workflow = JSON.parse(
    await readFile(root + "/workflow-evidence.json", "utf8"),
  );
if (
  after.failure ||
  workflow.failure ||
  after.scans.some((s) => s.violations.length)
)
  throw Error("A final passing capture and workflow run are required");
const esc = (s) =>
  s.replace(
    /[&<>"']/gu,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const files = (await readdir(root + "/after"))
    .filter((n) => n.endsWith(".png"))
    .sort(),
  before = new Set(await readdir(root + "/before"));
const pairs = files.filter(
  (n) => n.endsWith("-390-light.png") && before.has(n),
);
const states = (await readdir(root)).filter(
  (n) => n.endsWith(".png") && !n.includes("failure"),
);
await mkdir(root + "/artwork", { recursive: true });
for (const n of [
  "stash-icon-192.png",
  "stash-maskable-512.png",
  "stash-wordmark.svg",
])
  await copyFile("public/" + n, root + "/artwork/" + n);
const manifest = {
  at: new Date().toISOString(),
  sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
    windowsHide: true,
  }).trim(),
  captureAt: after.at,
  workflowAt: workflow.at,
  beforeSource: "5011f4e",
  screens: files,
  comparisons: pairs,
  states,
  scope:
    "Actual built local synthetic app. Main after screens use ordinary realistic visual fixtures; saved/review workflow supplements use the separate technical fixture. No mockups or production data. Physical Android/real IME/installation/TalkBack remain pending.",
};
await writeFile(
  root + "/gallery-manifest.json",
  JSON.stringify(manifest, null, 2),
);
const figure = (file, base = "after") =>
  `<figure><figcaption>${esc(file.replace(".png", "").replaceAll("-", " "))}</figcaption><a href="${base}/${file}"><img loading="lazy" src="${base}/${file}" alt="Actual Stash ${esc(file)}"></a></figure>`;
await writeFile(
  root + "/index.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stash mobile refinement — actual before and after</title><style>body{font:16px system-ui;color:#14304e;background:#eef3fa;margin:24px}h1{color:#104eae}p{max-width:1000px;line-height:1.6}a{color:#104eae}.grid,.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px}section{margin:32px 0}figure{margin:0;padding:16px;background:white;border-radius:16px}figcaption{margin-bottom:12px;overflow-wrap:anywhere}img{width:100%;height:620px;object-fit:contain;object-position:top}.pair{grid-template-columns:1fr 1fr;max-width:980px}.art{height:120px;max-width:360px}@media(max-width:620px){.pair{grid-template-columns:1fr}}</style><h1>Stash — mobile usability review</h1><p>${esc(manifest.scope)}</p><p><a href="http://127.0.0.1:3101/session">Open the running preview</a> (automatic synthetic login; no password). Start with Add, a personal Review/Edit/Confirm, Settle up, then Profile and Insights. Source checkpoint ${manifest.sourceCommit.slice(0, 7)}; main capture ${esc(after.at)}.</p><p><a href="after/evidence.json">Screens/axe/width evidence</a> · <a href="workflow-evidence.json">Financial workflow evidence</a> · <a href="gallery-manifest.json">Manifest</a></p><img class="art" src="artwork/stash-wordmark.svg" alt="Actual Stash wordmark"><img class="art" src="artwork/stash-icon-192.png" alt="Actual Stash application icon"><h2>Before and after — actual mobile screens</h2><p>Before is the saved5011f4e capture. Different heights show the actual amount of content. Click either image for full resolution. Newly captured pages without a baseline appear in the complete gallery below; no before image is invented.</p>${pairs.map((n) => `<section><h3>${esc(n.replace("-390-light.png", "").replaceAll("-", " "))}</h3><div class="pair">${figure(n, "before")}${figure(n)}</div></section>`).join("")}<h2>Actual review, success and keyboard supplements</h2><p>These are real interactions from the separate disposable technical fixture, not added financial records in the final visual preview. Keyboard images are viewport emulation, not proof of a physical Android keyboard.</p><div class="grid">${states.map((n) => figure(n, ".")).join("")}</div><h2>All ${files.length} updated mobile/desktop/theme/state captures</h2><div class="grid">${files.map((n) => figure(n)).join("")}</div></html>`,
);
console.log(
  `Actual mobile review gallery: ${root}/index.html (${files.length} main captures;${pairs.length} honest before/after pairs)`,
);
