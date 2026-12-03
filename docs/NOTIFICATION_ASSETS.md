# Notification artwork inventory

All four notification illustrations are original repository-native SVG drawings created for Stash. No third-party photographs, memes, fonts, scraped artwork, hotlinks or AI image generation were used. Standard system Arial/sans-serif rasterization; no font redistributed. This inventory does not add or change the project's overall licence.

| Asset                 | Caption                             | Source                                  |
| --------------------- | ----------------------------------- | --------------------------------------- |
| tiny-checkin.png      | Tiny check-in / clearer tomorrow    | Matching SVG in public/notification-art |
| receipt-detective.png | Less receipt mystery / more evening | Matching SVG                            |
| calm-ledger.png       | Calm ledger / clear head            | Matching SVG                            |
| weekly-plot.png       | The weekly plot / now with numbers  | Matching SVG                            |

Rebuild with `node scripts/notification-assets.mjs`. PNGs are capped at 20 KiB each. Generic art has no personal or financial information. Default deterministic image probability is 20%, configurable 0–25%; rotation does not imply an exact small-sample distribution. Browsers may ignore images. Telegram uses an approved app-origin asset URL and falls back to text after a definite media rejection; an ambiguous timeout must not trigger a second message. No images are necessary to understand an alert.
