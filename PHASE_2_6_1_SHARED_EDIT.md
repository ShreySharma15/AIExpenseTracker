# Shared editing: Phase 2.6.1 production

Released December3 after owner authorization, fresh verified recovery checkpoint and guarded018019 application. Do not reapply018. Actual financial edits were verified on the isolated restored copy; no real production record was edited for testing. Additional live financial acceptance is deferred by owner. See PHASE_2_6_1_PRODUCTION_ACCEPTANCE.md.

Open a shared transaction and expand **Edit shared expense details**. Description, category, date, coverage and note update the same record with an atomic version check and revision history. Changing date moves the entry to that reporting period. Shares, cash amounts, obligations and repayments stay unchanged, including after partial/full repayment. Repeated identical saves create one version; stale or unauthorized changes fail without a partial update.

For amount, payer, participants, group or split method, use **Review financial changes**. A new linked replacement reverses the original only when confirmation succeeds. Exact saved shares initialize the editor to preserve rounding; select another method explicitly if desired. Confirmation shows original/proposed full bill, personal share, cash movement, payer, group (including Unassigned), method and affected participant balances. Old entries without a stored source method say Not recorded rather than inventing it.

Active linked repayments/settlements block financial replacement. Metadata remains editable. To correct finances, first review and reverse linked payments, then replace the source and explicitly review the corrected repayments. No payment is silently removed, netted or reallocated. Original and replacement remain in history.

Migration 018 adds nullable coverage/metadata snapshots to existing financial/revision tables and preserves public mutation function identity and helper restrictions. No financial backfill is performed. Logical recovery version15 includes these fields; v13/v14 archives remain restorable with null additions. Use current recovery tools and an 018-ready isolated target for new archives. Historical CSV metadata dates are retained separately from current dates.

Rollback must preserve migrated data and updated recovery tools. A pre-018 application cannot validate version15 web exports; do not promise a transparent old-code rollback or downgrade the archive schema. Prefer a reviewed compatibility rollback build retaining current export/recovery handlers, or roll forward. Never drop metadata/history or restore over production as an application rollback.
