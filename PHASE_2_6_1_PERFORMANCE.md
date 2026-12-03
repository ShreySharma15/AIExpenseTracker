# Stage 1 performance evidence

All figures are from the production-built local app and disposable synthetic data. Three HTTP runs per route; small warm-run medians are indicative, not a production SLA or a controlled physical-device study. Browser timing is measured separately.

| Route | RPCs before → after | Local HTTP median before → after |
|---|---|---|
| /?month=2026-11 | 5 → 4 | 82 → 76 ms |
| /people?tab=groups | 6 → 3 | 59 → 40 ms |
| /people?tab=contacts | 6 → 3 | 46 → 29 ms |
| /people?tab=activity | 6 → 3 | 39 → 29 ms |
| /transactions?month=2026-11 | 7 → 4 | 66 → 46 ms |
| /insights?month=2026-11 | 9 → 7 | 101 → 69 ms |
| /reports?month=2026-11 | 7 → 4 | 47 → 34 ms |
| /settings | 1 → 1 | 25 → 26 ms |

Home timing varies within ordinary run noise; no universal percentage speedup is claimed. Request count and waterfall reductions are the deterministic result: People6→3; Transactions/Reports7→4; Insights9→7; Home5→4. Independent reads now start together after a single request-scoped owner check. Each measured request verifies the owner exactly once; no persistent/cross-session data cache was added.

## Interaction feedback

Fresh isolated Chromium at390/1440px, with900ms deliberately injected into navigation requests: before, no pending acknowledgement at213/142ms samples and Groups remained selected after clicking Contacts. After, actual click-to-month pending8.2/9.6ms, tab selection4.8/2.7ms. Requested month is displayed with a loading status; old monetary content is hidden. Repeated pending month taps do not advance multiple months, and an old response cannot overwrite a later page choice.

Observed after-navigation completion with this artificial900ms delay was approximately1.05–1.54seconds, including screenshot/test overhead. These measurements are not Android, bandwidth-shaped3G or hosted latency. Targets of100ms acknowledgement/300ms cached navigation/1s favorable fresh load are optimization goals, not guarantees. No measured cached-data speed claim is made; framework loading-boundary prefetch remains, and no full persistent financial cache was introduced.

## Freshness and safety

Authenticated focus/visibility return, reconnect, history revisit and explicit Refresh revalidate reads. Duplicate in-flight checks coalesce without dropping legitimate later events. Dirty edits are preserved unless the owner confirms discard; expired/unauthorized sessions hide the shell and redirect. Existing authoritative confirmation/idempotency and offline write blocking are preserved. Fifteen focused browser regressions and14 existing financial workflows pass.

## Root-cause limits

Local fake-backend RPC medians were mostly1.5–8ms. Existing date/owner/obligation/settlement indexes were inspected; this fixture does not justify speculative production index changes. Insights previously had directory/report waterfalls and unrelated Home queries; directory tabs also fetched unused activity/other-directory data. These measured request graphs were optimized.

Public production state was checked read-only:9da198c deployment succeeded, loginHTTP200, observed Vercel trace bom1→iad1. This is not a verified database region, configured deployment-region inventory or authenticated hosted performance measurement. No region/infrastructure change was made. Client bundle totals are aggregate artifacts, not initial-page payload; before/after bundle/hydration timing has not been established.

Source/build binding and exact evidence are in the progress document and ignored private/phase261 artifacts. Physical Android/IME and actual assistive technology remain unverified. No production mutation, push or deployment is authorized.


## Final seven-stage source recheck (December3)

Same source-bound isolated build PoIY7SJtTa6C7cUqqNySi, SHA2569789ea216f0c2485d60a23772a92bccf9fd9b279419eaeb3dabb31ec7edcb464. Final3-run local medians Home110ms/4RPC, Groups64/3, Contacts54/3, Activity52/3, Transactions91/4, Insights140/7, Reports72/4, Settings49/1; exactly one owner verification per request. These preserve the reduced request plans. Absolute latency is higher than earlier Stage1 samples on this laptop; fixture/workload/run conditions differ, so no end-to-end speedup is claimed from these final medians. Baseline and original after evidence are retained, not overwritten.

With900ms injected navigation delay, final390/1440 click-to-month acknowledgement14.4/14.8ms, tab5.2/6.2ms; old totals hidden while pending, completion1195/1299ms month and1224/1299ms tab. Measurement artifacts performance-final-http.json/performance-final-browser.json include source/build identity. Final16navigation regressions/14financial workflows/48theme-layout-axe scans pass in their separate scopes. No hosted/private/device/bundle/hydration guarantee is inferred.
