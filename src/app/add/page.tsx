import { randomUUID } from "node:crypto";
import { z } from "zod";
import { ownerSession } from "@/lib/supabase/server";
import { categoryContext, phase25Enabled } from "@/server/phase25";
import { phase2Enabled } from "@/server/phase2";
import { localDate } from "@/domain/dates";
import { monthRange } from "@/domain/dates";
import { webKinds } from "@/domain/web-entry";
import { splitMethods } from "@/domain/splits";
import {
  Composer,
  type ComposerOriginal,
  type ComposerPerson,
  type ComposerGroup,
} from "@/components/stash/composer";
import type { Query } from "@/domain/stash";
import Link from "@/components/stash/pending-link";
export const dynamic = "force-dynamic";
const decimal = (value: string) => {
  const n = BigInt(value);
  return (n / 100n).toString() + "." + (n % 100n).toString().padStart(2, "0");
};
export default async function AddPage({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams,
    { db, owner } = await ownerSession();
  const kind = z.enum(webKinds).safeParse(query.kind).data ?? "personal_add",
    person = z.uuid().safeParse(query.person).data;
  if (!phase25Enabled() || (kind !== "personal_add" && !phase2Enabled()))
    return (
      <main className="card">
        <h2>This entry type is paused</h2>
        <p>No transaction was saved.</p>
        <Link href="/">Return home</Link>
      </main>
    );
  const [context, people, groups, debts] = await Promise.all([
    categoryContext(db, owner),
    db.rpc("phase25_directory", {
      p_owner: owner,
      p_kind: "people",
      p_limit: 20,
      p_archived: ["receive", "repay", "net"].includes(kind),
    }),
    db.rpc("phase25_directory", {
      p_owner: owner,
      p_kind: "groups",
      p_limit: 20,
    }),
    person
      ? db.rpc("phase25_debts", {
          p_owner: owner,
          p_person: person,
          p_limit: 20,
        })
      : null,
  ]);
  if (people.error || groups.error || debts?.error)
    throw Error("Entry dependencies unavailable");
  const groupId = z.uuid().safeParse(query.group).data;
  const groupItems = groups.data.items as ComposerGroup[],
    personItems = people.data.items as ComposerPerson[];
  if (groupId && !groupItems.some((g) => g.id === groupId)) {
    const [start, end] = monthRange(localDate().slice(0, 7));
    const selected = await db.rpc("phase26_groups", {
      p_owner: owner,
      p_start: start,
      p_end: end,
      p_group: groupId,
    });
    if (selected.error) throw Error("Selected group unavailable");
    const g = selected.data.items[0];
    if (g && !g.archived_at) groupItems.push(g);
  }
  if (person && !personItems.some((p) => p.id === person)) {
    const selected = await db
      .from("people")
      .select("id,display_name,is_saved,archived_at")
      .eq("owner_id", owner)
      .eq("id", person)
      .maybeSingle();
    const balance = await db
      .from("phase2_balances")
      .select("receivable_paise,payable_paise")
      .eq("owner_id", owner)
      .eq("person_id", person)
      .maybeSingle();
    if (selected.error || balance.error)
      throw Error("Selected contact unavailable");
    if (selected.data)
      personItems.push({
        ...selected.data,
        receivable_paise: balance.data?.receivable_paise ?? "0",
        payable_paise: balance.data?.payable_paise ?? "0",
      });
  }
  const originalId = z.uuid().safeParse(query.replaces).data;
  let original: ComposerOriginal | undefined;
  if (originalId) {
    const { data, error } = await db.rpc("phase26_detail", {
      p_owner: owner,
      p_id: originalId,
    });
    if (error || !data || data.entry.kind !== "shared" || data.entry.voided)
      throw Error("Replacement source unavailable");
    if(data.obligations.some((o:{original_paise:string;remaining_paise:string})=>BigInt(o.remaining_paise)<BigInt(o.original_paise))){
      return <main className="card stack"><h2>Reverse linked payments before changing this bill</h2>
        <p>This shared expense has an active repayment or settlement. Changing its amount, payer or participants would change a debt that has already been paid.</p>
        <p>You can still edit its description, category, date, coverage and note. For a financial correction, reverse the linked payments first, replace the bill, then record the correct repayments after review.</p>
        <Link className="primary" href={'/transactions?detail='+originalId}>View shared expense and history</Link></main>;
    }
    const priorRequest=await db.from('phase25_requests').select('payload').eq('owner_id',owner).eq('source_key',data.event.source_key).eq('action','shared').maybeSingle();
    if(priorRequest.error)throw Error('Original split method unavailable');
    original = {
      id: originalId,
      version: data.entry.version,
      description: data.entry.description,
      amount: decimal(data.entry.amount_paise),
      date: data.entry.occurred_on,
      category_id: data.entry.category_id,
      cash:data.entry.cash_paise,
      payerName:data.event.payer_name,
      coverage:data.entry.coverage,
      method:z.enum(splitMethods).safeParse(priorRequest.data?.payload?.method).data??null,
      groupName:data.event.group_name,
      note: data.entry.note,
      payer: data.event.payer_id ?? "self",
      group: data.event.group_id ?? "",
      shares: data.shares.map(
        (s: { person_id: string | null; paise: string }) => ({
          id: s.person_id ?? "self",
          amount: decimal(s.paise),
        }),
      ),
    };
    if (original.group && !groupItems.some((g) => g.id === original!.group)) {
      const [start, end] = monthRange(localDate().slice(0, 7));
      const selected = await db.rpc("phase26_groups", {
        p_owner: owner,
        p_start: start,
        p_end: end,
        p_group: original.group,
      });
      if (selected.error) throw Error("Original group unavailable");
      if (selected.data.items[0]) groupItems.push(selected.data.items[0]);
    }
    const ids = original.shares
      .map((s) => s.id)
      .filter((id) => id !== "self" && !personItems.some((p) => p.id === id));
    if (ids.length) {
      const missing = await db
        .from("people")
        .select("id,display_name,is_saved,archived_at")
        .eq("owner_id", owner)
        .in("id", ids);
      if (missing.error) throw Error("Original participants unavailable");
      for (const p of missing.data)
        personItems.push({ ...p, receivable_paise: "0", payable_paise: "0" });
    }
  }
  return (
    <main>
      <Composer
        key={[kind, person, groupId, originalId].join(":")}
        kind={kind}
        today={localDate()}
        request={randomUUID()}
        context={context}
        people={personItems}
        groups={groupItems}
        initialPerson={person}
        initialGroup={groupId}
        debts={debts?.data?.items ?? []}
        initialDebtTotal={debts?.data?.total ?? 0}
        original={original}
      />
    </main>
  );
}
