# Phase 2.5 production release and acceptance

November30,2026 (Asia/Kolkata). **Status: MIGRATIONS VERIFIED; DEPLOYMENT/HOSTED ACCEPTANCE PENDING. Phase2.5 production is not complete.**

Owner accepts documented application database recovery scope and Auth/Vault/Storage/Cron/platform exclusions, confirms prior backup/key retained separately off-device, chooses controlled production rollout and authorizes the reviewed migration/deployment/test sequence subject to successful preflight. No Phase3.

## Release identity

- Reviewed branch `codex/phase-2-5`, HEAD `1bef29625a432e4cba1632810c61f0de2e979a24`; final audit READY WITH CONDITIONS. No unexpected application changes at entry; only final audit report untracked.
- Intended production URL: `https://expensetracker-psi-bay.vercel.app/`; production deployment commit verification pending.
- Existing expensive evidence reused:37 automated tests, lint/typecheck/default build,13 client-bundle scan,0 production vulnerabilities, native16 checks and local HTTP/Chromium. No new source change justifies repeating those suites.

## Preflight

| Gate | Evidence / status |
| --- | --- |
| Supabase source/schema | Read-only preflight confirmed001–009, owner present, public tables RLS,010–013 absent. Fresh/old encrypted inventories confirm unchanged original function definitions/policies, including quota reservation. All migration gates subsequently passed. |
| Backup freshness | Source records changed; NEW native capture2026-11-30T13:57:16Z, run20261130T135659Z, encrypted SHA256909e280a7f40ce8d76bf42be9aed920b19548e48dc521b3e2067eddfa5611b66. Isolated restore/upgrade exact preservation/security passed. Owner explicitly confirmed new archive/key retained separately off-device before migration. No managed-platform recovery claim. |
| Vercel | Authenticated verification completed; Production Phase2=true. Overview confirms Ready productiondf60713/main at intended domain. Phase2.5 absent/default disabled during migrations. Existing AI secrets are write-only; manual evidence below is distinguished from direct inspection. |
| Telegram identity/webhook | Existing AIExpenseTeackerBot identity/private owner chat confirmed, exact production webhook URL,0 pending updates/no recorded error. No webhook change. |
| Recovery scheduler | Exactly one active one-minute job; correct production Vault destination; secret equality checked via private digest/local comparison, recent Cron succeeded and scheduled HTTP200. No secrets displayed. |
| Gemini | AI Studio project visibly Free tier / Set up billing. Owner privately confirmed deployed key belongs to that project, model gemini-3.5-flash-lite, AI_FREE_TIER_ONLY=true, cap10. Existing15-second/explicit-only logic preserved. This binding/configuration evidence is owner attestation because Vercel secrets are write-only; no live request made during preflight. |

## Production migration and deployment

Applied reviewed010, corrected011,012,013 **once, in order**, while Phase2.5 disabled. Every transaction succeeded; exact original-column fingerprints of16 baseline tables/8 views and quota records matched after EACH file. Final owner reconciliation, all public table RLS, anonymous export denial, authenticated confirmation-RPC denial, service-role raw callback-read denial and all four markers passed. PostgREST reload notified. Completed2026-11-30T14:04:36Z. Do not reapply any successful file. No Git push/merge or Vercel deployment yet.

## Hosted acceptance, cleanup and financial preservation

All requested hosted Phase2.5 acceptance checks are pending. Use only explicitly identified Phase25Test records; settlements must be reversed before sources, then synthetic contacts/groups archived at zero balance. No synthetic production financial record created yet; no actual record modified or deleted. Never substitute API simulation for an actual UI test. Final original-record fingerprints/reconciliation and zero active synthetic records must be verified before sign-off.

## Resume

Read current progress and private release-state file. Complete mandatory preflight; stop on failed financial/security/configuration gate. Reuse retained test evidence. Do not apply migrations, push or enable the flag while preflight remains incomplete. Keep credentials/financial snapshots private and all services free.
