# Phase 2.6.1 progress

## Current authority / interruption recovery

December2,2026 (Asia/Kolkata). Branch codex/phase-2-6-1 from verified latest main9da198c. No production changes/push/merge/deployment authorized. Real ledger active; never use production for mutation tests. Original requirements retained in PHASE_2_6_1_IMPLEMENTATION_PLAN.md. Approved design unchanged; all new functionality deterministic, no Phase3/notifications/paid services.

## Stage status

| Stage | Status | Checkpoint |
|---|---|---|
|1 Performance | IN PROGRESS: baseline/investigation, no app change yet | pending |
|2 Telegram categories | PENDING stage1 gate | pending |
|3 Shared edit | PENDING stage2 gate | pending |
|4 Shared visibility | PENDING stage3 gate | pending |
|5 Repayment allocation buttons | PENDING stage4 gate | pending |
|6 Settlement shortcuts | PENDING stage5 gate | pending |
|7 Contacts-first | PENDING stage6 gate | pending |

Completed: read complete authorized brief/current release/acceptance/UX backlog and architecture; clean main equals fetched origin/main9da198c; requested branch created. Previous Phase2.6 manual net/Telegram deferrals remain unpassed, not undone by this phase.

Files created: implementation plan/progress/requirements matrix. Migrations created/applied: NONE. Commits: baseline9da198c; run git log for subsequent checkpoints. Tests: prior production48/native24/browser14 evidence only; new baseline pending. Known blockers: none; physical Android/private hosted performance access not established, will remain unverified if unavailable.

## Stage1 investigation

Inspecting actual server request graph before selecting changes. Existing stashData invokes5 independent RPCs after getUser; People invokes6 even on directory tabs; Insights adds directory hydration then extra annual/comparison/group requests. These are source observations, not measured causes. MonthPicker uses query Links and native GET month form; no localized pending UI. Financial forms already retain busy/idempotent authoritative confirmations. No architecture rewrite/cache change justified yet.

## Exact next steps

Inspect/reuse or safely restart only identified loopback preview processes; instrument bounded synthetic backend timing/counters, establish before timings/screenshots at mobile+desktop including delayed responses. Capture public hosted state separately. Finish Stage1 proposed solution based on measurements, implement/test, update evidence/matrix and commit before Stage2. Do not default Contacts until Stage7. Update this file after every significant step; preserve exact failed harness evidence separately.
