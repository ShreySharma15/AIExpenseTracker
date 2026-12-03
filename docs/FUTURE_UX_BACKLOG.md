# Deferred UX improvements

Recorded for the next development cycle during the authorized Phase2.6 release. None is implemented or included in release acceptance. Phase3 has not started.

| ID | Deferred request | Financial constraints |
|---|---|---|
| UX-001 | Recognize Telegram shared-expense categories with intuitive syntax, e.g. `80 vim+scrubber split W103, flat` | Confirm explicit category/group/participant interpretation; deterministic parsing; no automatic Gemini |
| UX-002 | Edit existing shared-expense details | Preserve existing version, dependency, replacement and audit safeguards |
| UX-003 | Change a shared-expense category after saving | Preserve historical labels and correction lineage |
| UX-004 | Improve shared-expense visibility and management | Avoid clutter and double-counting full bills versus personal shares |

Current supported commands and correction/replacement procedures remain in USER_GUIDE.md. These requests require a separate implementation scope and verification; do not add them during deployment.


## Phase2.6.1 development tracking

Local-only authorized work; none deployed. UX001–004 above remain pending production release and are implemented sequentially by this plan, not silently removed.

| ID | Scope | Development status |
|---|---|---|
|UX-001|Deterministic shared category syntax|Stage2 verified locally; df45f46; pending production approval|
|UX-002|Shared detail edits|Stage3 verified locally;409abda; pending production approval|
|UX-003|Shared category correction|Stage3 verified locally;409abda; pending production approval|
|UX-004|Shared visibility/same-record management|Stage4 verified locally;428c614; pending production approval|
|UX-005|PWA push/preferences|Explicitly DEFERRED, excluded|
|UX-006|Interactive Telegram repayment allocation|Stage5 verified locally;31b7d8c; pending production approval|
|UX-007|Relevant settlement/full/custom shortcuts|Stage6 verified locally;b604e3e; pending production approval|
|UX-008|Performance/pending/freshness/read optimization|Stage1 verified locally;6674f80; hosted/device timing pending|
|UX-009|Contacts-first People order/default|Stage7 verified locally;3017eaf; pending production approval|

See ../PHASE_2_6_1_PROGRESS.md, ../PHASE_2_6_1_REQUIREMENTS_MATRIX.md and ../PHASE_2_6_1_PERFORMANCE.md. No Phase3, production migrations/push/deployment or billing authorized.

Phase261 UX001: implemented and verified locally (explicit shared categories/directory clarification, all methods/legacy/notes, zero AI); not deployed. Stage2 evidence/checkpoint in PHASE_2_6_1_PROGRESS.md.

Phase261 UX002/UX003: shared metadata editor and reviewed financial replacement refinements implemented locally; financial changes remain restricted with active linked repayments. See PHASE_2_6_1_SHARED_EDIT.md and progress for verification gates; not deployed.

Phase261 UX004: compact shared marker, same-record all-date source links, category-report drill-through and named exact settlement status verified locally on mobile/desktop; no new ledger rows or migrations. Not deployed.

Phase261 UX006: explicit durable Telegram allocation buttons/full/partial/multi/edit/review/remaining/cancel and /value fallback verified locally with real isolated RPCs; auth/expiry/replay/native races and Unicode limits passed. Live Telegram pending controlled release; not deployed.

Phase261 UX007: direction-aware full/custom/zero settlement shortcuts and deterministic repayment wording verified locally; all proposals explicit, stale/replay/Undo protected, no automatic netting. Full61tests/current build/mobile-desktop compatibility PASS; live Telegram pending release. Not deployed.

Phase261 UX009: Contacts-first order/default with explicit Groups/Activity and group-specific return links verified locally390/1440, filter/archive/summary/pending behavior retained. Not deployed.
