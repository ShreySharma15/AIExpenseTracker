import { decimalPaise, maxPaise } from "./money.ts";
export type DraftDebt = {
  id: string;
  direction: string;
  remaining_paise: string;
};
/** Suggestions only. Authoritative review/confirmation still rechecks every debt.
 * Never choose FIFO or silently pick a larger-side debt from several options. */
export function maximumNetDraft(debts: DraftDebt[]) {
  const incoming = debts.filter((d) => d.direction === "receivable"),
    outgoing = debts.filter((d) => d.direction === "payable");
  const sum = (rows: DraftDebt[]) =>
    rows.reduce((n, d) => n + BigInt(d.remaining_paise), 0n);
  const a = sum(incoming),
    b = sum(outgoing),
    amount = a < b ? a : b;
  const allocations: Record<string, string> = {};
  if (amount > maxPaise)
    return {
      amount,
      allocations,
      complete: false,
      reason:
        "The maximum exceeds the supported per-transaction amount. Explicitly choose smaller allocations; nothing was selected automatically.",
    };
  if (!amount)
    return {
      amount,
      allocations,
      complete: false,
      reason: "Both directions need an outstanding amount.",
    };
  if (debts.length > 20)
    return {
      amount,
      allocations,
      complete: false,
      reason: "Choose at most 20 obligations for one transaction.",
    };
  const small = a <= b ? incoming : outgoing,
    large = a <= b ? outgoing : incoming;
  for (const d of small) allocations[d.id] = decimalPaise(d.remaining_paise);
  if (a === b)
    for (const d of large) allocations[d.id] = decimalPaise(d.remaining_paise);
  else if (large.length === 1) allocations[large[0].id] = decimalPaise(amount);
  else
    return {
      amount,
      allocations,
      complete: false,
      reason: `Smaller direction selected in full. Choose exactly ₹${decimalPaise(amount)} from the other direction; no debt was chosen automatically.`,
    };
  return {
    amount,
    allocations,
    complete: true,
    reason:
      "Unambiguous maximum proposed. Check the exact obligations in Review before confirming.",
  };
}
