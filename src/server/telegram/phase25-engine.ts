import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { categoryMatches, inferCategory, normalizeLabel, type CategoryContext } from "../../domain/categories.ts";
import { localDate } from "../../domain/dates.ts";
import { parseTelegramCorrection } from "../../domain/telegram-text.ts";
import { parseGroupedMoney, parsePersonalInput, type ParsedExpense } from "../../domain/expense-parser.ts";
import { formatPaise } from "../../domain/money.ts";
import { normalizeNote, extractNote } from "../../domain/notes.ts";
import { parseFinancialIntent25, type FinancialIntent, type SplitIntent } from "../../domain/phase25-intents.ts";
import { quotaText, reportWindow, type ReportPeriod } from "../../domain/reporting.ts";
import { allocateShares } from "../../domain/splits.ts";
import { prepareAiInput } from "../../domain/ai-input.ts";
import { actionAllowed25 } from "../../domain/feature-authorization.ts";

export type Store25 = { rpc<T>(name: string, args: Record<string, unknown>): Promise<T> };
type Data = Record<string, unknown>;
type Result = { status: string; token?: string; action?: string; preview?: string; payload?: Data; guard?: Data; result?: { ids?: string[]; id?: string }; duplicates?: unknown[]; state?: Data; source?: string; selected?: Choice };
type Choice = { key: string; label: string; id?: string; command?: string; saved?: boolean; direction?: string };
type Person = { id: string; display_name: string; exact?: boolean; aliases?: { id: string; alias: string }[]; archived_at?: string | null; receivable_paise?: string; payable_paise?: string };
type Group = { id: string; name: string; exact: boolean; members: { id: string; name: string; archived: boolean }[] };
type Debt = { id: string; direction: "receivable" | "payable"; remaining_paise: string; occurred_on: string; event_id: string; description:string;kind:string;group_id:string|null;group_name:string|null;metadata_version:number };
type Allocation = {obligation_id:string;paise:string};
type Page<T> = { total: number; items: T[] };
type History = { total: number; entries: { id: string; kind: string; description: string; amount_paise: string; personal_paise: string; occurred_on: string; category: string | null; note: string | null }[] };
type Report = { personal_paise: string; paid_paise: string; received_paise: string; average_paise: string; days: number; categories: { name: string; personal_paise: string }[]; previous?: Report };
type Context = { intent: FinancialIntent; resolved: Record<string, Person>; new_people: { id: string; name: string; saved: boolean }[]; group?: Group; targetChecked?: boolean };
type Flow = { kind: string; await_input: boolean; choices: Choice[]; context?: Context; name?: string; person?: Person; debts?: Debt[]; intent?: FinancialIntent; direction?: string; command?: string; offset?: number; query?:string;allocations?:Allocation[];selectedDebt?:string };
type Button = { text: string; callback_data: string };
export type Message25 = { method: "sendMessage"; chat_id: string; text: string; link_preview_options: { is_disabled: true }; reply_markup?: { inline_keyboard: Button[][] }; additional?:Message25[] };
export type Response25 = Message25 | { method: "batch"; replies: (Message25 | { method: "answerCallbackQuery"; callback_query_id: string; text: string })[] };
export type Options25 = {
  owner: string; user: string; chat: string; bot: string; phase2: boolean; enabled?:boolean; aiLimit: number;
  now?: () => Date; ai: (input: string, date: string, context: CategoryContext) => Promise<{ kind: string; items?: unknown[]; text?: string }>;
};
const money = (value: string) => formatPaise(BigInt(value));
const help25 = "Personal: 150 lunch · 200 groceries: bread · yesterday 80 auto\nBatch: 150 lunch; 80 auto\nSplit: 900 dinner split Rahul, Karan\nExact: 900 dinner split exact me 300, Rahul 400, Karan 200\nPercent: 1000 dinner split percent me 50%, Rahul 30%, Karan 20%\nWeights: 600 dinner split weights me 1, Rahul 2\nDebt: lent Rahul 500 · borrowed 400 from Rahul · Rahul returned 200 · repaid Rahul 100 · I paid Rahul 100 · settle Rahul\n/today /yesterday /week /month /last /balance /people /groups /categories /quota\nRepayments offer debt buttons and full/custom choices; review before Save. Use /ai explicitly for personal parsing. /cancel closes an active interaction. /value TEXT answers a requested field; /clear removes a requested note. /add, /edit and /undo remain supported.";
const eventSchema = z.object({ from: z.object({ id: z.number().int() }), chat: z.object({ id: z.number().int(), type: z.literal("private") }), message_id: z.number().int(), date: z.number().int(), text: z.string() });
const updateSchema = z.object({ update_id: z.number().int(), message: eventSchema.optional(), edited_message: eventSchema.optional(), callback_query: z.object({ id: z.string(), from: z.object({ id: z.number().int() }), data: z.string(), message: z.object({ chat: z.object({ id: z.number().int(), type: z.literal("private") }) }) }).optional() });
const uuid = (hex: string) => hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
const button = (token: string, choice: string, label: string): Button => ({ text: label, callback_data: `v25:${token.replaceAll("-", "")}:${choice}` });
const noteLine = (value: unknown) => typeof value === "string" && value ? "\nNote: " + value : "";
const personalPreview = (items: readonly { description: string; paise: string; category: string; occurred_on: string; note?: string | null }[]) => items.map((p, i) => `${i + 1}. ${money(p.paise)} — ${p.description}\n${p.category} · ${p.occurred_on}${noteLine(p.note)}`).join("\n\n");

/** All state is in PostgreSQL. Transport/provider injection keeps local tests isolated. */
export class Telegram25 {
  private db: Store25;
  private config: Options25;
  constructor(db: Store25, config: Options25) { this.db=db;this.config=config; }
  private call<T>(name: string, args: Data = {}) { return this.db.rpc<T>(name, { p_owner: this.config.owner, ...args }); }
  private say(text: string, rows?: Button[][]): Message25 {
    if ([...text].length > 4000) return this.say("This result is too long for one Telegram message. Use /last with a narrower search, or the authenticated dashboard/export. No text was silently truncated.");
    return { method: "sendMessage", chat_id: this.config.chat, text, link_preview_options: { is_disabled: true }, ...(rows?.length ? { reply_markup: { inline_keyboard: rows } } : {}) };
  }
  private async stage(source: string, action: string, payload: Data, preview: string, guard: Data = {}, parent?: string) {
    if ([...preview].length > 3500) throw Error("Review is too long. Send fewer entries or shorter notes; nothing was saved.");
    return parent ? this.call<Result>("phase25_complete_flow", { p_source: source, p_expected: parent, p_action: action, p_payload: payload, p_preview: preview, p_guard: guard })
      : this.call<Result>("phase25_stage", { p_source: source, p_action: action, p_payload: payload, p_preview: preview, p_guard: guard });
  }
  private async flow(source: string, flow: Flow, text: string, parent?: string, guard:Data={}) {
    return this.render(await this.stage(source, "flow", flow as unknown as Data, text, guard, parent), source);
  }
  private async render(row: Result, source: string): Promise<Message25> {
    if(row.status==='pending'&&row.token&&!row.guard&&['receive','repay','net'].includes(row.action??''))row={...row,...await this.call<Result>('phase25_action',{p_token:row.token})};
    if (row.status === "saved") return this.saved(row, source);
    if (row.status === "busy") return this.say("Finish the active interaction with /value, or /cancel before starting another.");
    if (row.status === "input") return this.say("Send /value followed by the new value. For a note, /clear removes it. /cancel stops without saving.");
    if (row.status === "batch_note") return this.say("For a batch, edit each saved entry's note separately. Cancel this draft if its notes are wrong.");
    if (row.status !== "pending" || !row.token) return this.say("This action is closed, expired or changed. Use /last or resend a complete entry.");
    if (row.action === "flow") {
      const flow = row.payload as unknown as Flow;
      return this.say(row.preview ?? "Choose", flow.choices.map(c => [button(row.token!, c.key, c.label)]));
    }
    const rows = [[button(row.token, "save", row.duplicates?.length ? "Save anyway" : "Save"), button(row.token, "cancel", "Cancel")]];
    if(row.guard?.allocation_context)rows.push([button(row.token,'allocations','Edit allocations')]);
    if (["personal_add", "shared", "lend", "borrow", "receive", "repay", "net"].includes(row.action ?? "")) rows.push([button(row.token, "note", "Add/edit note")]);
    if(row.duplicates?.length){
      const evidence=z.array(z.object({position:z.number().int(),matched_position:z.number().int().nullable(),occurred_on:z.string(),paise:z.string().regex(/^\d+$/u),description:z.string(),category:z.string(),note:z.string().nullable()})).max(12).parse(row.duplicates);
      const blocks=evidence.map(d=>`Incoming entry ${d.position} matches ${d.matched_position===null?'an existing expense':`batch entry ${d.matched_position}`}\n${money(d.paise)} — ${d.description}\n${d.category} · ${d.occurred_on}\nExisting note: ${d.note??'(empty)'}`);
      const incoming='Possible recent duplicate(s). One match per affected entry is shown. Compare before Save anyway.\n\nIncoming:\n'+row.preview;
      const combined=incoming+'\n\nExisting matches:\n'+blocks.join('\n\n');
      if([...combined].length<=3900)return this.say(combined,rows);
      const pages:string[]=[];let page='Possible recent duplicate(s) — existing matches (one per affected entry):';
      for(const block of blocks){if([...page+'\n\n'+block].length>3500){pages.push(page);page=block;}else page+='\n\n'+block;}
      if(page)pages.push(page);
      return {...this.say(incoming,rows),additional:pages.map(p=>this.say(p))};
    }
    return this.say('Review before saving:\n\n'+row.preview,rows);
  }
  private async report(period: ReportPeriod) {
    const w = reportWindow(period, this.config.now?.());
    return { window: w, data: await this.call<Report>("phase25_report", { p_start: w.start, p_end: w.end, p_previous_start: w.previousStart, p_previous_end: w.previousEnd, p_phase2: this.config.phase2 }) };
  }
  private async totals() {
    const [today, month] = await Promise.all([this.report("today"), this.report("month")]);
    return `Today: ${money(today.data.personal_paise)} | This month: ${money(month.data.personal_paise)}`;
  }
  private async saved(row: Result, source: string): Promise<Message25> {
    const ids = row.result?.ids ?? (row.result?.id ? [row.result.id] : []);
    const all: History["entries"] = [];
    const controls: Button[][] = [];
    // IDs remain internal; bounded lookup avoids publishing ledger identifiers in ordinary replies.
    for (const id of ids.slice(0, 12)) {
      const control = await this.call<Result>("phase25_controls", { p_source: `${source}:control:${id}`, p_kind: row.result?.ids || row.action?.startsWith("personal_") ? "personal" : "phase2", p_id: id });
      if (control.status === "pending" && control.token) {
        const snap = control.payload?.snapshot as Data;
        all.push({ id, kind: control.payload?.entity === "personal" ? "personal" : String(snap.kind), description: String(snap.description), amount_paise: String(snap.paise ?? snap.amount_paise), personal_paise: String(snap.paise ?? snap.personal_paise), occurred_on: String(snap.occurred_on), category: snap.category as string | null, note: snap.note as string | null });
        controls.push([button(control.token, "edit", `Edit ${all.length}`), button(control.token, "undo", `Undo ${all.length}`)]);
      }
    }
    return this.say("Saved ✓\n" + all.map((p, i) => `${i + 1}. ${money(p.amount_paise)} — ${p.description}\n${p.category ?? p.kind} · ${p.occurred_on}${noteLine(p.note)}`).join("\n\n") + "\n" + await this.totals(), controls);
  }
  private async context() { return this.call<CategoryContext>("phase25_context"); }
  private async directory<T>(kind: string, query: string, offset = 0, archived = false) {
    return this.call<Page<T>>("phase25_directory", { p_kind: kind, p_query: query, p_offset: offset, p_limit: 10, p_archived: archived });
  }
  private async exactPerson(name: string) {
    const rows = (await this.directory<Person>("people", name)).items.filter(p => p.exact);
    if (rows.length !== 1) throw Error("Choose one active contact by its exact name or alias. Use /people to check matches.");
    return rows[0];
  }
  private async advance(source: string, ctx: Context, parent?: string): Promise<Message25> {
    let intent = ctx.intent;
    if (intent.kind === "shared" && intent.categoryCheck) {
      const label = intent.categoryCheck;
      const [people, groups] = await Promise.all([this.directory<Person>("people", label), this.directory<Group>("groups", label)]);
      if (!people.items.some(p => p.exact) && !groups.items.some(g => g.exact)) {
        throw Error(`Clarify “${label}”: it resembles a category but has no exact saved contact or group match. Use an active category before split or | category, or save the intended contact explicitly. Nothing saved.`);
      }
    }
    if (intent.kind === "shared" && intent.categoryTail) {
      const label = intent.categoryTail;
      const [people, groups] = await Promise.all([this.directory<Person>("people", label), this.directory<Group>("groups", label)]);
      if (people.items.some(p => p.exact) || groups.items.some(g => g.exact)) {
        throw Error(`“${label}” matches a category and a saved contact or group. Nothing saved. Put the category before split (900 dinner, Food split Rahul, Karan), or use | Food after the complete participant list to clarify.`);
      }
    }
    if (intent.kind === "shared" && !ctx.targetChecked && (intent.target || intent.groupCandidate)) {
      const name = intent.target ?? intent.groupCandidate!;
      const groups = (await this.directory<Group>("groups", name)).items.filter(g => g.exact);
      if (groups.length) return this.flow(source, { kind: "target", context: ctx, await_input: true, choices: [
        ...groups.map((g, i) => ({ key: `g${i}`, label: `Group: ${g.name}`, id: g.id })), { key: "names", label: "Use as contact name(s)" }, { key: "cancel", label: "Cancel" },
      ] }, "Choose explicitly between the saved group and named contact(s).", parent);
      ctx.targetChecked = true;
    }
    if (intent.kind === "shared" && intent.target) {
      intent = { ...intent, target: undefined, participants: [{ name: null, value: "1" }, { name: intent.target, value: "1" }] };
      ctx.intent = intent;
    }
    const names = intent.kind === "shared" ? [...intent.participants.map(p => p.name), intent.payer].filter((p): p is string => p !== null) : [intent.person];
    for (const name of names) {
      const key = normalizeLabel(name);
      if (ctx.resolved[key]) continue;
      const found = (await this.directory<Person>("people", name)).items;
      const exact = found.filter(p => p.exact);
      if (exact.length === 1) { ctx.resolved[key] = exact[0]; continue; }
      const similar = found.length ? found.slice(0, 4) : (await this.directory<Person>("people", [...name].slice(0, 3).join(""))).items.slice(0, 4);
      return this.flow(source, { kind: "resolve", context: ctx, name, await_input: true, choices: [
        ...similar.map((p, i) => ({ key: `p${i}`, id: p.id, label: `Existing: ${p.display_name}` })),
        { key: "saved", label: `New saved contact: ${name}`, saved: true }, { key: "once", label: `New one-time contact: ${name}`, saved: false }, { key: "cancel", label: "Cancel" },
      ] }, `Choose who “${name}” means. No contact is created until final Save.`, parent);
    }
    const existing = Object.values(ctx.resolved).filter(p => !ctx.new_people.some(n => n.id === p.id));
    const guard: Data = { people: [...new Map(existing.map(p => [p.id, { id: p.id, name: p.display_name }])).values()] };
    const person = (name: string) => ctx.resolved[normalizeLabel(name)];
    if (intent.kind === "shared") {
      if (intent.count !== undefined && intent.count !== intent.participants.length) throw Error("Split count must include Me and match all participants.");
      const ids = intent.participants.map(p => p.name === null ? null : person(p.name).id);
      const payer = intent.payer === null ? null : person(intent.payer).id;
      if (new Set(ids).size !== ids.length || !ids.includes(null) || !ids.includes(payer)) throw Error("Choose unique participants including Me and the payer; aliases cannot duplicate a participant.");
      const shares = allocateShares(BigInt(intent.amount), intent.method, intent.participants.map(p => BigInt(p.value)));
      const categories = await this.context();
      const category = intent.category
        ? categories.categories.find(c => !c.archived && c.id === intent.category!.id && c.name === intent.category!.name)
        : inferCategory(intent.description, categories);
      if (!category) throw Error("Choose an active Other category before continuing.");
      guard.categories = [{ id: category.id, name: category.name }];
      if (ctx.group) guard.group = { id: ctx.group.id, name: ctx.group.name, members: ctx.group.members.map(p => p.id) };
      const labels = intent.participants.map(p => p.name === null ? "Me" : person(p.name).display_name);
      const preview = `${intent.date} · ${intent.description} · ${money(intent.amount)}\n${category.name} · Paid by ${intent.payer === null ? "Me" : person(intent.payer).display_name}\n`
        + labels.map((p, i) => `${p}: ${formatPaise(shares[i])}${ids[i] !== payer && shares[i] > 0n ? ` · owes ${intent.payer === null ? "Me" : person(intent.payer).display_name}` : ""}`).join("\n")
        + `\nPersonal share: ${formatPaise(shares[ids.indexOf(null)])} · Cash paid: ${payer === null ? money(intent.amount) : money("0")}${noteLine(intent.note)}`;
      return this.render(await this.stage(source, "shared", { date: intent.date, amount: intent.amount, description: intent.description, category: category.name, payer, group: ctx.group?.id ?? null, method: intent.method,
        shares: ids.map((person_id, i) => ({ person_id, value: intent.participants[i].value })), note: intent.note, new_people: ctx.new_people }, preview, guard, parent), source);
    }
    const p = person(intent.person);
    if (intent.kind === "balance") return this.say(`${p.display_name}\nOwes you: ${money(p.receivable_paise ?? "0")}\nYou owe: ${money(p.payable_paise ?? "0")}`);
    if (intent.kind === "settle") {
      const receive=BigInt(p.receivable_paise??'0'),pay=BigInt(p.payable_paise??'0'),both=receive>0n&&pay>0n,choices:Choice[]=[];
      if(receive===0n&&pay===0n)return this.say(`${p.display_name}: all settled. No outstanding balance in either direction. No payment or hidden credit was created.`);
      if(receive>0n){if(!both&&receive<=999999999999n)choices.push({key:'receive_full',label:'Receive full '+formatPaise(receive)});choices.push({key:'receive',label:both?'Receive repayment':'Receive custom amount'});}
      if(pay>0n){if(!both&&pay<=999999999999n)choices.push({key:'repay_full',label:'Pay full '+formatPaise(pay)});choices.push({key:'repay',label:both?'Pay repayment':'Pay custom amount'});}
      if(both)choices.push({key:'net',label:'Explicitly net opposite debts'});choices.push({key:'cancel',label:'Cancel'});
      return this.flow(source,{kind:'settle',person:p,intent,await_input:true,choices},`${p.display_name}: owes you ${money(p.receivable_paise??'0')}; you owe ${money(p.payable_paise??'0')}. Choose explicitly; no automatic netting. Full proposals are displayed before Save.`,parent,this.allocationGuard(p,[]));
    }
    if (intent.kind === "receive" || intent.kind === "repay") return this.debtFlow(source, p, intent, parent);
    if (!("date" in intent)) throw Error("Choose a loan direction and amount.");
    const description = `${intent.kind === "lend" ? "Loan given to" : "Loan received from"} ${p.display_name}`;
    guard.balances=[{id:p.id,receivable:p.receivable_paise??"0",payable:p.payable_paise??"0"}];
    const before = intent.kind === "lend" ? p.receivable_paise ?? "0" : p.payable_paise ?? "0";
    return this.render(await this.stage(source, intent.kind, { person: p.id, date: intent.date, amount: intent.amount, description, note: intent.note, new_people: ctx.new_people },
      `${intent.date} · ${description} · ${money(intent.amount)}\n${intent.kind === "lend" ? "Owes you" : "You owe"}: ${money(before)} → ${formatPaise(BigInt(before) + BigInt(intent.amount))}${noteLine(intent.note)}`, guard, parent), source);
  }
  private async debtFlow(source: string, person: Person, intent: FinancialIntent, parent?: string, net = false) {
    person={id:person.id,display_name:person.display_name,receivable_paise:person.receivable_paise,payable_paise:person.payable_paise};
    const direction = "amount" in intent && intent.kind === "receive" ? "receivable" : "payable";
    const page = await this.call<Page<Debt>>("phase25_debts", { p_person: person.id, p_direction: net ? null : direction, p_limit: 20 });
    if (!page.total) throw Error("No eligible debt. No repayment or hidden credit was created.");
    if (page.total > 20) throw Error("More than 20 outstanding debts. Use the dashboard to choose explicit allocations.");
    const debts = page.items.map(({id,direction,remaining_paise,occurred_on,event_id,description,kind,group_id,group_name,metadata_version})=>({id,direction,remaining_paise,occurred_on,event_id,description,kind,group_id,group_name,metadata_version}));
    if(!net&&'amount' in intent&&BigInt(intent.amount)>debts.reduce((n,d)=>n+BigInt(d.remaining_paise),0n))throw Error('Repayment exceeds the outstanding balance. No payment or hidden credit was created.');
    if (!net && debts.length === 1 && "amount" in intent) return this.settlement(source, person, intent, debts, [{ obligation_id: debts[0].id, paise: intent.amount }], parent);
    return this.allocationList(source,{kind:'allocate',await_input:true,choices:[],person,intent,debts,direction:net?'net':direction,allocations:[],offset:0},parent);
  }
  private async fullSettlement(source:string,person:Person,kind:'receive'|'repay',note:string|null,parent:string):Promise<Message25>{
    const replay=await this.call<Result|null>('phase25_replay',{p_source:source});
    if(replay){
      const current=replay.status==='pending'&&replay.token?{...replay,...await this.call<Result>('phase25_action',{p_token:replay.token})}:replay;
      const reply=await this.render(current,source);
      if(current.status!=='pending')return reply;
      const context=current.guard?.allocation_context as Flow|undefined;
      if(!context?.person||!context.debts||!context.allocations)return this.say('The full proposal is unavailable. Cancel and start a fresh settlement. No new payment was saved.');
      return this.fullProposal(reply,context.person,context.debts,context.allocations,kind);
    }
    person={id:person.id,display_name:person.display_name,receivable_paise:person.receivable_paise,payable_paise:person.payable_paise};
    const page=await this.call<Page<Debt>>('phase25_debts',{p_person:person.id,p_direction:kind==='receive'?'receivable':'payable',p_limit:20});
    if(!page.total||page.total>20)throw Error('Full repayment needs one to twenty current obligations. Use the dashboard for more; no payment was saved.');
    const debts=page.items.map(({id,direction,remaining_paise,occurred_on,event_id,description,kind,group_id,group_name,metadata_version})=>({id,direction,remaining_paise,occurred_on,event_id,description,kind,group_id,group_name,metadata_version}));
    const amount=debts.reduce((n,d)=>n+BigInt(d.remaining_paise),0n);
    if(amount>999999999999n||amount!==BigInt((kind==='receive'?person.receivable_paise:person.payable_paise)??'0'))throw Error('Balance changed or exceeds the single-payment limit. Start a fresh custom review; no payment was saved.');
    const intent:FinancialIntent={kind,person:person.display_name,date:localDate(this.config.now?.()),amount:amount.toString(),note};
    const reply=await this.settlement(source,person,intent,debts,debts.map(d=>({obligation_id:d.id,paise:d.remaining_paise})),parent);
    return this.fullProposal(reply,person,debts,debts.map(d=>({obligation_id:d.id,paise:d.remaining_paise})),kind);
  }
  private fullProposal(reply:Message25,person:Person,debts:Debt[],allocations:Allocation[],kind:'receive'|'repay'){
    if(reply.reply_markup?.inline_keyboard.flat().some(b=>b.text==='Save')){
      const pages:Message25[]=[];
      const selected=allocations.map(a=>({allocation:a,debt:debts.find(d=>d.id===a.obligation_id)!}));
      for(let offset=0;offset<selected.length;offset+=4)pages.push(this.say(`Full ${kind==='receive'?'receipt':'payment'} proposal · ${person.display_name}\n`+selected.slice(offset,offset+4).map(({allocation:a,debt:d},i)=>`${offset+i+1}. ${this.debtText(d)}\nAllocate ${money(a.paise)} → remaining ${formatPaise(BigInt(d.remaining_paise)-BigInt(a.paise))}`).join('\n\n')+'\nNo payment is posted until final Save.'));
      return {...reply,additional:[...(reply.additional??[]),...pages]};
    }
    return reply;
  }
  private debtText(d:Debt,short=false){
    const description=short?[...d.description].slice(0,12).join('')+([...d.description].length>12?'…':''):d.description;
    const group=short?[...(d.group_name??'')].slice(0,8).join('')+([...(d.group_name??'')].length>8?'…':''):d.group_name;
    return `${d.kind==='shared'?(short?'Shared':'Shared expense'):'Loan'} · ${d.occurred_on} · ${description}${group?' · '+group:''}`;
  }
  private allocationGuard(person:Person,debts:Debt[]):Data{
    return {people:[{id:person.id,name:person.display_name}],balances:[{id:person.id,receivable:person.receivable_paise??'0',payable:person.payable_paise??'0'}],
      obligations:debts.map(d=>({id:d.id,remaining:d.remaining_paise})),events:debts.map(d=>({id:d.event_id,version:d.metadata_version,group_id:d.group_id,group_name:d.group_name}))};
  }
  private async allocationList(source:string,f:Flow,parent?:string):Promise<Message25>{
    const debts=f.debts!,allocations=f.allocations??[],offset=f.offset??0,net=f.direction==='net';
    const received=allocations.filter(a=>debts.find(d=>d.id===a.obligation_id)?.direction==='receivable').reduce((n,a)=>n+BigInt(a.paise),0n),paid=allocations.filter(a=>debts.find(d=>d.id===a.obligation_id)?.direction==='payable').reduce((n,a)=>n+BigInt(a.paise),0n);
    const target='amount' in f.intent!?BigInt(f.intent!.amount):null,remaining=target===null?null:target-received-paid;
    const list=debts.slice(offset,offset+5);
    const choices:Choice[]=list.map((d,i)=>({key:'d'+(offset+i),id:d.id,label:`${allocations.some(a=>a.obligation_id===d.id)?'✓ ':''}${offset+i+1}. ${money(d.remaining_paise)} · ${[...d.description].slice(0,28).join('')}${target===BigInt(d.remaining_paise)?' · exact match':''}`}));
    if(offset>0)choices.push({key:'prev',label:'Previous obligations'});if(offset+5<debts.length)choices.push({key:'next',label:'More obligations'});
    if(net?received>0n&&received===paid:remaining===0n)choices.push({key:'review',label:'Review repayment'});
    choices.push({key:'cancel',label:'Cancel'});
    return this.flow(source,{...f,kind:'allocate',await_input:true,choices},`${f.person!.display_name}: choose what this payment settles.\n`+
      list.map((d,i)=>`${offset+i+1}. ${this.debtText(d)}\n${d.direction==='receivable'?'Owes you':'You owe'}: ${money(d.remaining_paise)} outstanding${target===BigInt(d.remaining_paise)?' · exact amount match (choose explicitly)':''}`).join('\n\n')+
      '\n\nSelected: '+(allocations.length?allocations.map(a=>`${debts.findIndex(d=>d.id===a.obligation_id)+1}=${money(a.paise)}`).join('; '):'none')+
      (net?`\nSelected receive ${formatPaise(received)}; pay ${formatPaise(paid)}. Allocate equal totals to opposite directions.`:`\nPayment ${target===null?'not set':formatPaise(target)} · Remaining to allocate: ${remaining===null?'choose amounts':formatPaise(remaining)}`)+
      '\nChoose a debt for full, remaining or partial amount. /value 1=100;2=50 remains supported. No FIFO or automatic netting.',parent,this.allocationGuard(f.person!,debts));
  }
  private async allocationMenu(source:string,f:Flow,id:string,parent:string):Promise<Message25>{
    const debt=f.debts!.find(d=>d.id===id);if(!debt)throw Error('Debt unavailable; cancel and review current balances.');
    const other=(f.allocations??[]).filter(a=>a.obligation_id!==id).reduce((n,a)=>n+BigInt(a.paise),0n);
    const available=f.direction==='net'||!('amount' in f.intent!)?BigInt(debt.remaining_paise):BigInt(f.intent!.amount)-other;
    const full=BigInt(debt.remaining_paise),choices:Choice[]=[];
    if(full<=available)choices.push({key:'full',label:'Full '+money(debt.remaining_paise)});
    else if(available>0n)choices.push({key:'remaining',label:'Allocate remaining '+formatPaise(available)});
    choices.push({key:'partial',label:'Enter partial amount'});
    if(f.allocations?.some(a=>a.obligation_id===id))choices.push({key:'remove',label:'Remove allocation'});
    choices.push({key:'back',label:'Back to obligations'},{key:'cancel',label:'Cancel'});
    return this.flow(source,{...f,kind:'allocation_choice',await_input:true,selectedDebt:id,choices},this.debtText(debt)+`\nOutstanding: ${money(debt.remaining_paise)}\nChoose an explicit allocation; nothing is saved yet.`,parent,this.allocationGuard(f.person!,f.debts!));
  }
  private async applyAllocation(source:string,f:Flow,paise:string,parent:string){
    const debt=f.debts!.find(d=>d.id===f.selectedDebt);if(!debt)throw Error('Choose a current obligation.');
    const allocations=(f.allocations??[]).filter(a=>a.obligation_id!==debt.id),amount=BigInt(paise);
    if(amount<=0n||amount>BigInt(debt.remaining_paise)||f.direction!=='net'&&'amount' in f.intent!&&allocations.reduce((n,a)=>n+BigInt(a.paise),amount)>BigInt(f.intent!.amount))throw Error('Allocation exceeds the payment or outstanding amount. Enter a smaller amount.');
    return this.allocationList(source,{...f,allocations:[...allocations,{obligation_id:debt.id,paise}],selectedDebt:undefined},parent);
  }
  private async settlement(source: string, person: Person, intent: FinancialIntent, debts: Debt[], allocations: { obligation_id: string; paise: string }[], parent?: string, net = false) {
    const date = "date" in intent ? intent.date : localDate(this.config.now?.());
    const selected = allocations.map(a => ({ allocation: a, debt: debts.find(d => d.id === a.obligation_id)! }));
    if (!selected.length || new Set(allocations.map(a=>a.obligation_id)).size!==allocations.length || selected.some(({ allocation: a, debt: d }) => !d || d.occurred_on > date || BigInt(a.paise) <= 0n || BigInt(a.paise) > BigInt(d.remaining_paise))) throw Error("Allocation exceeds a current debt or predates it. No overpayment was saved.");
    const received = selected.filter(x => x.debt.direction === "receivable").reduce((s, x) => s + BigInt(x.allocation.paise), 0n);
    const paid = selected.filter(x => x.debt.direction === "payable").reduce((s, x) => s + BigInt(x.allocation.paise), 0n);
    const action = net ? "net" : intent.kind;
    if (net ? received === 0n || received !== paid : ("amount" in intent && received + paid !== BigInt(intent.amount))) throw Error("Allocation totals do not match. Netting requires equal opposite amounts for the same person.");
    const context:Flow={kind:'allocate',await_input:true,choices:[],person,intent,debts,direction:net?'net':intent.kind==='receive'?'receivable':'payable',allocations,offset:0};
    const guard={...this.allocationGuard(person,selected.map(x=>x.debt)),allocation_context:context};
    return this.render({...await this.stage(source, action, { date, description: `${action} · ${person.display_name}`, allocations, note: intent.note },
      `${date} · ${action} · ${person.display_name}\nAllocated · outstanding before → after:\n` + selected.map(({ allocation: a, debt: d }) => `${debts.findIndex(item=>item.id===d.id)+1}. ${this.debtText(d,true)}\n${d.direction}: ${money(a.paise)} · ${money(d.remaining_paise)} → ${formatPaise(BigInt(d.remaining_paise) - BigInt(a.paise))}`).join("\n")
      + `\nContact outstanding: owes you ${money(person.receivable_paise??'0')} → ${formatPaise(BigInt(person.receivable_paise??'0')-received)}; you owe ${money(person.payable_paise??'0')} → ${formatPaise(BigInt(person.payable_paise??'0')-paid)}`
      + `\nReceive: ${formatPaise(received)} · Pay: ${formatPaise(paid)}\nCash movement: ${formatPaise(received-paid)} · Personal spending: ₹0.00${noteLine(intent.note)}`,guard,parent),guard}, source);
  }
  private async choice(row: Result): Promise<Message25> {
    const f = row.payload as unknown as Flow, selected = row.selected!, parent = row.token!;
    if (f.kind === "nav") return this.command(row.source!, selected.command!, f.query??"", f.offset ?? 0);
    if(f.kind==='allocate'){
      if(selected.key==='prev'||selected.key==='next')return this.allocationList(row.source!,{...f,offset:(f.offset??0)+(selected.key==='next'?5:-5)},parent);
      if(selected.key==='review')return this.settlement(row.source!,f.person!,f.intent!,f.debts!,f.allocations??[],parent,f.direction==='net');
      if(selected.id)return this.allocationMenu(row.source!,f,selected.id,parent);
    }
    if(f.kind==='allocation_choice'||f.kind==='allocation_amount'){
      if(selected.key==='back')return this.allocationList(row.source!,f,parent);
      if(selected.key==='remove')return this.allocationList(row.source!,{...f,allocations:f.allocations?.filter(a=>a.obligation_id!==f.selectedDebt)},parent);
      if(selected.key==='partial')return this.flow(row.source!,{...f,kind:'allocation_amount',choices:[{key:'back',label:'Back to obligations'},{key:'cancel',label:'Cancel'}]},'Enter the amount for this obligation, for example /value 100. No numbered reference is needed.',parent,this.allocationGuard(f.person!,f.debts!));
      const debt=f.debts!.find(d=>d.id===f.selectedDebt)!;
      if(selected.key==='full')return this.applyAllocation(row.source!,f,debt.remaining_paise,parent);
      if(selected.key==='remaining'&&'amount' in f.intent!)return this.applyAllocation(row.source!,f,(BigInt(f.intent!.amount)-(f.allocations??[]).filter(a=>a.obligation_id!==debt.id).reduce((n,a)=>n+BigInt(a.paise),0n)).toString(),parent);
    }
    if (f.kind === "resolve") {
      const ctx = f.context!, key = normalizeLabel(f.name!);
      if (selected.id) {
        const people = await this.directory<Person>("people", f.name!);
        const p = people.items.find(p => p.id === selected.id) ?? (await this.directory<Person>("people", [...f.name!].slice(0, 3).join(""))).items.find(p => p.id === selected.id);
        if (!p) throw Error("Contact changed. Cancel and try again.");
        ctx.resolved[key] = p;
      } else {
        const id = randomUUID(); ctx.new_people.push({ id, name: f.name!, saved: selected.saved! }); ctx.resolved[key] = { id, display_name: f.name! };
      }
      return this.advance(row.source!, ctx, parent);
    }
    if (f.kind === "target") {
      const ctx = f.context!; ctx.targetChecked = true;
      if (selected.id) {
        const intent = ctx.intent as SplitIntent;
        const group = (await this.directory<Group>("groups", intent.target ?? intent.groupCandidate!)).items.find(g => g.id === selected.id);
        if (!group || group.members.some(p => p.archived)) throw Error("Group changed or contains archived contacts.");
        ctx.group = group; ctx.intent = { ...intent, target: undefined, participants: [{ name: null, value: "1" }, ...group.members.map(p => ({ name: p.name, value: "1" }))] };
        for (const p of group.members) ctx.resolved[normalizeLabel(p.name)] = { id: p.id, display_name: p.name };
      }
      return this.advance(row.source!, ctx, parent);
    }
    if (f.kind === "settle") {
      const kind = selected.key;
      if (kind === "net") return this.debtFlow(row.source!, f.person!, f.intent!, parent, true);
      if(kind==='receive_full'||kind==='repay_full')return this.fullSettlement(row.source!,f.person!,kind==='receive_full'?'receive':'repay',f.intent!.note,parent);
      const amount=BigInt((kind==='receive'?f.person!.receivable_paise:f.person!.payable_paise)??'0');
      return this.flow(row.source!, { kind: "settle_amount", await_input: true, choices: [...(amount>0n&&amount<=999999999999n?[{key:'full',label:(kind==='receive'?'Receive full ':'Pay full ')+formatPaise(amount)}]:[]),{ key: "cancel", label: "Cancel" }], person: f.person, intent: f.intent, direction: kind }, "Enter the custom amount, for example 100 (or /value 100), or choose the displayed full proposal. Nothing is saved before review and Save.", parent,this.allocationGuard(f.person!,[]));
    }
    if(f.kind==='settle_amount'&&selected.key==='full')return this.fullSettlement(row.source!,f.person!,f.direction as 'receive'|'repay',f.intent!.note,parent);
    return this.say("Use /value for the requested input or /cancel.");
  }
  private async input(source: string, raw: string, clear: boolean): Promise<Message25> {
    const active = await this.call<Result>("phase25_input_value", { p_source: source, p_op: "get" });
    if(active.status==='stale')return this.say('This interaction changed or expired. Nothing new was saved. Resend the payment to review current obligations.');
    if (!active.state) return this.say("No active field. Use /last and Edit, or resend the financial action.");
    const state = active.state;
    const action=state.kind==='draft_note'?String(state.action):state.kind==='flow'?'flow':'controls';
    if(!actionAllowed25(action,state.kind==='flow'?state.payload as Data:state,{phase2:this.config.phase2,phase25:this.config.enabled!==false}))return this.say('This feature is paused. Use /cancel; no changes were saved.');
    if (state.kind === "draft_note") {
      const payload = state.payload as Data, note = clear ? null : normalizeNote(raw);
      if (state.action === "personal_add") payload.items = (payload.items as Data[]).map(p => ({ ...p, note })); else payload.note = note;
      if(['receive','repay','net'].includes(String(state.action))&&(state.guard as Data)?.allocation_context){
        const f=(state.guard as Data).allocation_context as Flow;
        return this.settlement(source,f.person!,{...f.intent!,note},f.debts!,f.allocations??[],String(state.flow_token),f.direction==='net');
      }
      const preview = state.action === "personal_add" ? personalPreview(payload.items as ParsedExpense[]) : String(state.preview) + "\nReplacement note: " + (note ?? "(empty)");
      return this.render(await this.stage(source, String(state.action), payload, preview, state.guard as Data, String(state.flow_token)), source);
    }
    if (state.kind === "flow") {
      if (clear) throw Error("Use /value for an amount or allocation; /clear applies only to a requested note.");
      const f = state.payload as unknown as Flow, parent = String(state.flow_token);
      if (f.kind === "settle_amount") return this.debtFlow(source, f.person!, { kind: f.direction as "receive" | "repay", person: f.person!.display_name, date: localDate(this.config.now?.()), amount: parseGroupedMoney(raw).toString(), note: f.intent!.note }, parent);
      if(f.kind==='allocation_amount')return this.applyAllocation(source,f,parseGroupedMoney(raw).toString(),parent);
      if (f.kind === "allocate") {
        const allocations = raw.split(";").map(part => {
          const m = /^\s*(\d{1,2})\s*=\s*(.+?)\s*$/.exec(part); const debt = m ? f.debts![Number(m[1]) - 1] : undefined;
          if (!m || !debt) throw Error("Use numbered allocations such as /value 1=100;2=50.");
          return { obligation_id: debt.id, paise: parseGroupedMoney(m[2]).toString() };
        });
        if (new Set(allocations.map(a => a.obligation_id)).size !== allocations.length) throw Error("Each debt can appear only once.");
        return this.settlement(source, f.person!, f.intent!, f.debts!, allocations, parent, f.direction === "net");
      }
      throw Error("Choose one of the offered buttons, or /cancel.");
    }
    const value = state.field === "paise" && !clear ? parseGroupedMoney(raw).toString() : raw;
    return this.render(await this.call<Result>("phase25_input_value", { p_source: source, p_op: clear ? "clear" : "value", p_value: value }), source);
  }
  private async callback(source: string, token: string, key: string): Promise<Message25> {
    const row = await this.call<Result>("phase25_action", { p_token: token });
    if (row.status !== "pending" && row.status !== "used" && row.status !== "saved") return this.render(row, source);
    // Cancellation remains safe while either feature is paused. All other
    // actions share one authorization decision, including management/controls.
    if(key==='cancel'){
      const result=row.action==='flow'?await this.call<Result>('phase25_flow_choice',{p_source:source,p_token:token,p_choice:'cancel'}):await this.call<Result>('phase25_finish',{p_token:token,p_cancel:true});
      const reply=await this.render(result,source);if(row.guard?.ai_request)reply.text+='\n'+quotaText(await this.call('phase25_quota'));return reply;
    }
    if(!actionAllowed25(row.action,row.payload,{phase2:this.config.phase2,phase25:this.config.enabled!==false}))return this.say('This feature is paused. Cancel the draft; no changes were saved.');
    if(key==='allocations'&&row.guard?.allocation_context&&['receive','repay','net'].includes(row.action??'')){
      const closed=await this.call<Result>('phase25_finish',{p_token:token,p_cancel:true});
      if(closed.status==='saved')return this.render({...closed,action:row.action},source);
      const f=structuredClone(row.guard.allocation_context) as Flow;
      f.intent={...f.intent!,note:normalizeNote(row.payload?.note)};
      return this.allocationList(source,f);
    }
    if (row.action === "flow") {
      const result = await this.call<Result>("phase25_flow_choice", { p_source: source, p_token: token, p_choice: key });
      return result.status === "choice" ? this.choice(result) : this.render(result, source);
    }
    if (row.action === "controls") {
      if (key === "edit") {
        if (row.status !== "pending") return this.say("Control already used. Refresh with /last.");
        const fields = row.payload?.entity === "personal" ? [["paise", "Amount"], ["description", "Description"], ["category", "Category"], ["occurred_on", "Date"], ["note", "Note"]] : [["note", "Note"]];
        return this.say("Choose a field. Shared/debt financial corrections use the dashboard and preserve linked-settlement ordering.", fields.map(([key, label]) => [button(token, key, label)]));
      }
      return this.render(await this.call<Result>("phase25_open_control", { p_source: source, p_token: token, p_choice: key }), source);
    }
    if (key === "note") {
      const reply=await this.render(await this.call<Result>("phase25_note_prompt", { p_source: source, p_token: token }), source);
      if(row.guard?.ai_request)reply.text+="\n"+quotaText(await this.call("phase25_quota"));
      return reply;
    }
    if (key !== "save" && key !== "cancel") return this.say("Unsupported action. Refresh with /last.");
    const saved = await this.call<Result>("phase25_finish", { p_token: token, p_cancel: key === "cancel" });
    const reply=await this.render({ ...saved, action: row.action }, source);
    if(row.guard?.ai_request)reply.text+="\n"+quotaText(await this.call("phase25_quota"));
    return reply;
  }
  private async command(source: string, command: string, args: string, offset = 0): Promise<Message25> {
    const splitExamples:Record<string,string>={split_equal:"900 dinner split Me, Rahul, Karan",split_exact:"900 dinner split exact Me 300, Rahul 400, Karan 200",split_percent:"1000 dinner split percent Me 50%, Rahul 30%, Karan 20%",split_weights:"600 dinner split weights Me 1, Rahul 2"};
    if(splitExamples[command])return this.say("Send a complete split using your own amount, description and contacts:\n"+splitExamples[command]+"\nAdd : note if needed. Include Me, use unique people, and check the payer in the review before Save.");
    if (["start", "help"].includes(command)) return this.flow(source, { kind: "nav", await_input: false, choices: ["today", "month", "last", "balance", "people", "groups", "categories", "quota"].map(c => ({ key: c, label: "/" + c, command: c })) }, help25);
    if (["today", "yesterday", "week", "month"].includes(command)) {
      const { window: w, data: r } = await this.report(command as ReportPeriod);
      const history = await this.call<History>("phase25_history", { p_start: w.start, p_end: w.end, p_limit: 5, ...(this.config.phase2 ? {} : { p_kind: "personal" }) });
      return this.say(`${w.label}\nPersonal spending: ${money(r.personal_paise)}\nCash paid: ${money(r.paid_paise)} · received: ${money(r.received_paise)}\nDaily average (${r.days} calendar days): ${money(r.average_paise)}\nPrevious period: ${money(r.previous!.personal_paise)}\n` + r.categories.map(c => `${c.name}: ${money(c.personal_paise)}`).join("\n") + "\nLatest entries:\n" + history.entries.map(e => `${e.occurred_on} · ${e.description} · personal ${money(e.personal_paise)}${noteLine(e.note)}`).join("\n"));
    }
    if (command === "quota") return this.say(quotaText(await this.call("phase25_quota")));
    if (command === "cancel") return this.render(await this.call("phase25_input_value", { p_source: source, p_op: "cancel" }), source);
    if (command === "value" || command === "clear") return this.input(source, args, command === "clear");
    if (command === "last") {
      const page = await this.call<History>("phase25_history", { p_limit: 5, p_offset: offset, p_search: args, ...(this.config.phase2 ? {} : { p_kind: "personal" }) });
      const rows: Button[][] = [];
      for (const [i, e] of page.entries.entries()) {
        const c = await this.call<Result>("phase25_controls", { p_source: `${source}:last:${e.id}`, p_kind: e.kind === "personal" ? "personal" : "phase2", p_id: e.id });
        if (c.token) rows.push([button(c.token, "edit", `Edit ${i + 1}`), button(c.token, "undo", `Undo ${i + 1}`)]);
      }
      if (offset + 5 < page.total) {
        const nav = await this.stage(`${source}:next`, "flow", { kind: "nav", await_input: false, offset: offset + 5, query:args,choices: [{ key: "next", label: "Next 5", command: "last" }] }, "More recent entries");
        if (nav.token) rows.push([button(nav.token, "next", "Next 5")]);
      }
      return this.say(`Recent ${offset + 1}–${offset + page.entries.length} of ${page.total}\n` + page.entries.map((e, i) => `${i + 1}. ${e.occurred_on} · ${e.kind} · ${money(e.amount_paise)} · ${e.description}${noteLine(e.note)}`).join("\n\n"), rows);
    }
    if (!this.config.phase2 && ["people", "groups", "balance"].includes(command)) return this.say("Phase 2 is disabled.");
    if (command === "balance") {
      if (args) { const p = await this.exactPerson(args); return this.say(`${p.display_name}\nOwes you: ${money(p.receivable_paise ?? "0")}\nYou owe: ${money(p.payable_paise ?? "0")}`); }
      const b = await this.call<{ receivable_paise: string; payable_paise: string; total: number; items: (Person & { person_id: string })[] }>("phase25_balances", { p_limit: 10, p_offset: offset });
      return this.say(`Owed to you: ${money(b.receivable_paise)}\nYou owe: ${money(b.payable_paise)}\n` + b.items.map(p => `${p.display_name}: owed ${money(p.receivable_paise!)} · owe ${money(p.payable_paise!)}`).join("\n") + (b.total > offset + 10 ? "\nMore: /balance page " + (offset / 10 + 2) : ""));
    }
    if (["people", "groups", "categories"].includes(command)) return this.management(source, command, args, offset);
    return this.say(help25);
  }
  private async management(source: string, command: string, args: string, offset: number): Promise<Message25> {
    const parts = args.split("|").map(s => s.trim());
    const op = /^(add|rename|save|archive|alias|unalias|forget)\s+(.+)$/iu.exec(parts[0]);
    if(op){
      op[1]=op[1].toLowerCase();
      if([...op[2]].length>80&&op[1]!=="forget")throw Error("Use a name of at most 80 characters.");
      if(["rename","alias","unalias"].includes(op[1])&&(!parts[1]||[...parts[1]].length>80))throw Error("Provide the new name or alias after |, using at most 80 characters.");
    }
    if (command === "categories") {
      const context = await this.context();
      if (!op) return this.say("Categories:\n" + context.categories.map(c => c.name + (c.archived ? " (archived)" : "")).join("\n") + "\nLearned exact descriptions:\n" + Object.entries(context.learned ?? {}).map(([d, id]) => d + " → " + context.categories.find(c => c.id === id)?.name).join("\n") + "\n/categories add Hobbies\n/categories rename Hobbies | Leisure\n/categories alias Leisure | hobby\n/categories archive Leisure\n/categories forget exact description");
      const [, action, name] = op;
      const category = categoryMatches(name, context);
      const id = category.length === 1 ? category[0].id : undefined;
      if (!["add", "forget"].includes(action) && !id) throw Error("Choose one active category.");
      if (!["add", "rename", "archive", "alias", "forget"].includes(action)) throw Error("Unsupported category action.");
      return this.render(await this.stage(source, action === "forget" ? "forget" : `category_${action}`, { id: id ?? null, name: ["rename", "alias"].includes(action) ? parts[1] : name }, `Confirm category ${action}: ${name}${parts[1] ? " → " + parts[1] : ""}`), source);
    }
    if (command === "people") {
      if (!op) {
        const p = await this.directory<Person>("people", args, offset);
        return this.say("People:\n" + p.items.map(p => `${p.display_name}${p.aliases?.length ? " (" + p.aliases.map(a => a.alias).join(", ") + ")" : ""} · owed ${money(p.receivable_paise!)} · owe ${money(p.payable_paise!)}`).join("\n") + `\n${offset + p.items.length}/${p.total}\n/people add Rahul\n/people rename Rahul | Rahul S\n/people save Rahul\n/people alias Rahul | R\n/people unalias Rahul | R\n/people archive Rahul\n/people page 2`);
      }
      const [, action, name] = op;
      if (action === "add") return this.render(await this.stage(source, "person_add", { name, saved: true }, `Create saved contact ${name}?`), source);
      const person = await this.exactPerson(name), guard = { people: [{ id: person.id, name: person.display_name }] };
      let payload: Data = { id: person.id, name: parts[1] ?? person.display_name };
      let kind = action === "archive" ? "person_archive" : action === "alias" ? "alias_add" : action === "unalias" ? "alias_remove" : "person_edit";
      if (!["rename", "save", "archive", "alias", "unalias"].includes(action)) throw Error("Unsupported contact action.");
      if (action === "save") payload.saved = true;
      if (action === "alias") payload = { person: person.id, name: parts[1] };
      if (action === "unalias") { const alias = person.aliases?.find(a => normalizeLabel(a.alias) === normalizeLabel(parts[1] ?? "")); if (!alias) throw Error("Alias not found in the displayed first 20 aliases. Use the dashboard for older aliases."); payload = { id: alias.id }; kind = "alias_remove"; }
      return this.render(await this.stage(source, kind, payload, `Confirm ${action}: ${person.display_name}${parts[1] ? " → " + parts[1] : ""}. Archiving preserves debts and history.`, guard), source);
    }
    if (!op) {
      const p = await this.directory<Group>("groups", args, offset);
      return this.say("Groups (Me is included automatically when splitting):\n" + p.items.map(g => `${g.name}: ${g.members.map(p => p.name + (p.archived ? " (archived)" : "")).join(", ")}`).join("\n") + `\n${offset + p.items.length}/${p.total}\n/groups add Roommates | Rahul, Karan\n/groups rename Roommates | Flatmates\n/groups save Roommates | Rahul, Karan\n/groups archive Roommates\n/groups page 2`);
    }
    const [, action, name] = op;
    const group = (await this.directory<Group>("groups", name)).items.filter(g => g.exact);
    if(action==="add"&&group.length)throw Error("That group exists. Use /groups save NAME | MEMBERS to explicitly change it.");
    if (action !== "add" && group.length !== 1) throw Error("Choose one exact active group name.");
    const guard: Data = group.length === 1 ? { group: { id: group[0].id, name: group[0].name, members: group[0].members.map(p => p.id) } } : {};
    if (action === "archive") return this.render(await this.stage(source, "group_archive", { id: group[0].id }, `Archive group ${name}?`, guard), source);
    if (!["add", "save", "rename"].includes(action)) throw Error("Use add, save, rename or archive.");
    const members = action === "rename" ? group[0].members.map(p => ({ id: p.id, display_name: p.name })) : await Promise.all((parts[1] ?? "").split(",").map(n => this.exactPerson(n.trim())));
    guard.people = members.map(p => ({ id: p.id, name: p.display_name }));
    return this.render(await this.stage(source, "group", { ...(group.length === 1 ? { id: group[0].id } : {}), name: action === "rename" ? parts[1] : name, members: members.map(p => p.id) }, `Confirm group ${name}: ${members.map(p => p.display_name).join(", ")}`, guard), source);
  }
  private async ai(source: string, text: string, instant: Date) {
    const q = async () => quotaText(await this.call("phase25_quota"));
    if(!text.trim())return this.say("Use /ai I spent 250 on lunch today, or enter 250 lunch without AI.\n"+await q());
    const context = await this.context();
    const { financial } = extractNote(text);
    const comma = financial.lastIndexOf(","), explicit = comma >= 0 && categoryMatches(financial.slice(comma + 1), context).length === 1;
    if (!prepareAiInput(explicit ? financial.slice(0, comma) : financial)) return this.say("Use deterministic entry for sensitive or shared/debt details.\n" + await q());
    if (this.config.aiLimit !== 10) return this.say("Gemini is paused. Use 150 lunch or /add.\n" + await q());
    const reservation = await this.call<string>("reserve_ai_request", { p_source: source, p_limit: 10 });
    if (reservation === "duplicate") {
      const prior = await this.call<Result | null>("phase25_replay", { p_source: source });
      if (prior) {const reply=await this.render(prior,source);reply.text+="\n"+await q();return reply;}
      const legacy = await this.call<{ items: unknown[] } | null>("phase25_legacy_ai", { p_source: source });
      if (legacy) {
        const preview=personalPreview(legacy.items as ParsedExpense[]);
        if([...preview].length>3500)return this.say("Recovered draft is too long. Use smaller manual entries.\n"+await q());
        const reply=await this.render(await this.call("phase25_review_personal", { p_source: source, p_items: legacy.items, p_preview: preview, p_force_review: true }), source);
        reply.text+="\n"+await q();return reply;
      }
      // Another worker may still be preparing the accepted request. Do not cache
      // a premature 'no draft' reply over its result, or call the provider again.
      throw new StoreError25();
    }
    if (reservation !== "reserved") return this.say((reservation === "slow_down" ? "Wait 15 seconds between AI requests." : "Daily AI quota reached. It resets at the time below.") + " Use 150 lunch or /add 150 lunch | Food.\n" + await q());
    let result: Awaited<ReturnType<Options25["ai"]>>;
    try { result = await this.config.ai(text, localDate(instant), context); }
    catch { return this.say("Gemini failed. No expense saved. Use 150 lunch or /add. Accepted requests still consume quota.\n" + await q()); }
    if (result.kind !== "expenses" || !result.items) return this.say((result.kind==="quota"?"Gemini provider quota reached.":result.kind==="unavailable"?"Gemini is unavailable.":"Clarify the entry.")+" No expense saved. Use 150 lunch or /add.\n" + await q());
    const items = result.items as ParsedExpense[];
    const preview=personalPreview(items);
    if([...preview].length>3500)return this.say("AI draft is too long to review safely. Send fewer entries or use manual entry. No expense was saved.\n"+await q());
    const reply = await this.render(await this.call("phase25_review_personal", { p_source: source, p_items: items, p_preview: preview, p_force_review: true }), source);
    reply.text += "\n" + await q(); return reply;
  }
  private async legacyCorrection(source:string,text:string,instant:Date){
    const replay=await this.call<Result|null>("phase25_replay",{p_source:source});
    if(replay)return this.render(replay,source);
    const edit=/^\/edit(?:@\w+)?\s+([0-9a-f-]{36})\s+([1-9]\d*)\s+([\s\S]+)$/iu.exec(text);
    let action:string,payload:Data;
    if(edit){
      const parsed=parsePersonalInput("/add "+edit[3],instant,await this.context());
      if(parsed.status!=="valid"||parsed.value.length!==1)return this.say("Use /edit ID VERSION YYYY-MM-DD 150 lunch | Food, or /last and Edit.");
      const {explicit_category:explicitCategory,...item}=parsed.value[0];
      const patch:Data={...item};
      if(extractNote(edit[3]).financial===edit[3].trim())delete patch.note;
      const current=await this.call<Result>("phase25_controls",{p_source:source+":legacy",p_kind:"personal",p_id:edit[1]});
      const snapshot=current.payload?.snapshot as Data|undefined;
      action="personal_edit";payload={id:edit[1],version:Number(edit[2]),patch,learn:explicitCategory&&snapshot?.category_id!==item.category_id};
    }else{
      let parsed;try{parsed=parseTelegramCorrection(text,instant);}catch{return this.say("Use /undo ID VERSION, or /last and Undo.");}
      action="personal_void";payload={id:parsed.id,version:parsed.version};
    }
    const result=await this.call<Result["result"]>("phase25_mutate",{p_source:source,p_action:action,p_payload:payload});
    return this.render({status:"saved",action,result},source);
  }
  async handle(raw: unknown): Promise<Response25 | null> {
    const parsed = updateSchema.safeParse(raw);
    if (!parsed.success) return null;
    const update = parsed.data, cb = update.callback_query, msg = update.message ?? update.edited_message;
    const from = cb?.from ?? msg?.from, chat = cb?.message.chat ?? msg?.chat;
    if (String(from?.id) !== this.config.user || String(chat?.id) !== this.config.chat) return null;
    if(this.config.enabled===false&&!cb)return null;
    if (cb && !cb.data.startsWith("v25:")) return null; // Legacy pending drafts retain their handlers.
    const key = `update:${this.config.bot}:${update.update_id}`;
    const fingerprint = createHash("sha256").update(JSON.stringify(update)).digest("hex");
    const cached = await this.call<{ status: string; response: Response25 } | null>("phase25_cached_update", { p_source: key, p_fingerprint: fingerprint });
    if (cached) return cached.status === "replay" ? cached.response : this.say("Update already handled. Check /last before resending.");
    const source = cb ? `callback:${this.config.bot}:${this.config.chat}:${update.update_id}` : `telegram:${this.config.bot}:${this.config.chat}:${msg!.message_id}`;
    let reply: Message25;
    try {
      if (cb) {
        const match = /^v25:([0-9a-f]{32}):([a-z0-9_]{1,16})$/u.exec(cb.data);
        reply = match ? await this.callback(source, uuid(match[1]), match[2]) : this.say("Invalid action. Refresh with /last.");
      } else if (update.edited_message) reply = this.say("Editing a Telegram message does not change a saved expense. Use /last and Edit.");
      else {
        const text = msg!.text.trim(), instant = new Date(msg!.date * 1000);
        if ([...text].length > 1000) reply = this.say("Send at most 1,000 characters.");
        else {
          const cmd = /^\/(\w+)(?:@\w+)?(?:\s+([\s\S]*))?$/u.exec(text);
          if(cmd)cmd[1]=cmd[1].toLowerCase();
          if (cmd && ["edit", "undo"].includes(cmd[1])) reply=await this.legacyCorrection(source,text,instant);
          else if (cmd && cmd[1] !== "add") {
            const page = /^page\s+([1-9]\d{0,3})$/u.exec(cmd[2] ?? "");
            reply = cmd[1] === "ai" ? await this.ai(source, cmd[2] ?? "", instant) : await this.command(source, cmd[1], page ? "" : cmd[2] ?? "", page ? (Number(page[1]) - 1) * (cmd[1]==="last"?5:10) : 0);
          } else {
            const replay = await this.call<Result | null>("phase25_replay", { p_source: source });
            const active = await this.call<Result>("phase25_input_value", { p_source: source, p_op: "get" });
            if (replay) reply = await this.render(replay, source);
            else if(active.status==='stale')reply=this.say('The previous interaction changed or expired. Nothing new was saved. Send this entry again to start a fresh review.');
            else if (active.status === "input") {
              const f=active.state?.kind==='flow'?active.state.payload as Flow:undefined;
              reply=f&&['settle_amount','allocation_amount'].includes(f.kind)&&/^₹?\s*\d[\d,]*(?:\.\d+)?$/u.test(text)?await this.input(source,text,false):this.say("An interaction is active. Use the offered buttons, /value TEXT, or /cancel. This message was not saved.");
            }
            else {
              const context = await this.context();
              const intent = parseFinancialIntent25(text, instant, context);
              if (intent) reply = !this.config.phase2 ? this.say("Phase 2 is disabled.") : intent.status !== "valid" ? intent.status==='ambiguous'&&/\bsplit\b/iu.test(extractNote(text).financial)
                ? await this.flow(source,{kind:"nav",await_input:false,choices:["equal","exact","percent","weights"].map(method=>({key:method,label:method,command:"split_"+method}))},intent.message+"\nChoose a split method for an exact supported example; no entry has been saved.")
                : this.say(intent.message) : intent.value.kind === "balance" ? await this.command(source,"balance",intent.value.person) : await this.advance(source, { intent: intent.value, resolved: {}, new_people: [] });
              else {
                const items = parsePersonalInput(text, instant, context);
                if (items.status !== "valid") reply=this.say(items.message);
                else {
                  const preview=personalPreview(items.value);
                  if ([...preview].length>3500) throw Error("Batch review is too long. Send fewer entries; nothing was saved.");
                  reply=await this.render(await this.call("phase25_review_personal", { p_source: source, p_items: items.value, p_preview: preview }), source);
                }
              }
            }
          }
        }
      }
    } catch (error) {
      // Never expose database/provider errors or payloads. Validation messages are local only.
      if (error instanceof StoreError25) throw error;
      reply = this.say(error instanceof Error ? error.message : "Check the supplied value. Nothing was saved.");
    }
    const {additional,...main}=reply;
    const replies=[...(cb?[{method:'answerCallbackQuery' as const,callback_query_id:cb.id,text:'Processed. See the message below.'}]:[]),...(additional??[]),main];
    const response:Response25=replies.length===1?main:{method:'batch',replies};
    return this.call<Response25>("phase25_record_update", { p_source: key, p_fingerprint: fingerprint, p_response: response });
  }
}
export class StoreError25 extends Error { constructor() { super("Phase 2.5 storage unavailable; retry through recovery."); } }
export class ValidationError25 extends Error { constructor(){super("Invalid or changed details. Check the requested field, category, date or allocation; use /cancel to start again. No new entry was saved.");} }
export const isPhase25Callback=(raw:unknown)=>updateSchema.safeParse(raw).data?.callback_query?.data.startsWith('v25:')===true;
