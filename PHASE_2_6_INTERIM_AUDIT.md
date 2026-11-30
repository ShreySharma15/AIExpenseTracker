# Phase 2.6 interim independent audit — Stage 3

December 1, 2026 (Asia/Kolkata). **Not final acceptance or production authorization.**

The independent `phase26_independent_audit` subagent inspected the plan, tracking documents, actual working diff, financial/security/recovery functions and Composer without editing files or accessing production. This implementation-side record compiles its reported findings and remediation evidence. A fresh comprehensive review remains required after all screens/stages are implemented.

| Finding | Independent evidence | Remediation / current verification |
|---|---|---|
| P1: split preview/submission participant order differed | Isolated ₹1 Me/A/B reproduction: preview Me34, saved A34; independent source/domain recheck passed fix | Submit ordered hidden `chosen` IDs; checkboxes have no submitted participant name. Added domain regression; rebuilt browser/native gate pending |
| P1: paginated group/original participants missing from preview | Source showed `flatMap` dropped unloaded IDs and shifted amounts | Hydrate selected group members and original source IDs separately from directory pages; fail closed if any label missing; retain removable selected archived participants. Browser pagination regression pending |
| P2: cancelled web source became usable after logical restore | Independent actual PGlite export/restore reproduced cancelled→pending→saved | Insert permanent `phase25_requests` closed tombstones immediately for cancel/expiry/stale, including prepare-time expiry. Actual logical recovery replay regression added/passed before latest label changes; fresh run pending |
| P2: >20 debts inaccessible on initial settlement deep link | Source: total initialized from page length | Pass actual initial total; explicit Load more obligations fetch. 21+ obligation browser regression pending |
| P2: stale labels could be re-reviewed under a new guard | Rename before Prepare or between Prepare/Confirm retained old client labels | Submit expected selected labels/group membership; SQL rejects obsolete dependencies before staging and returns authoritative names/members/balances. Re-review retains fresh dependencies and requires explicit group membership refresh. Targeted tests running; browser/native pending |

Other audit-driven safeguards: selected-person validation binds all settlement allocations; contact/group row locks precede dependency recheck; paused-feature confirmation uses the stored review action rather than a client kind field; cancellation remains allowed while paused. These changes reuse canonical financial posting, keep INR integer paise, retain original ledger/quota/replay data and are local only.

Do not interpret source/domain or isolated tests as hosted UI acceptance. Production was not changed and no production records/provider requests were created. Mandatory review findings stay open until their affected unit/database/browser/native checks pass and the reviewer rechecks them.
