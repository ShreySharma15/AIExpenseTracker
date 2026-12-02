import { isCalendarDate, localDate } from "./dates.ts";
import { categoryMatches, defaultCategoryContext, normalizeLabel, resemblesCategory, type CategoryContext } from "./categories.ts";
import { parseGroupedMoney, type ParseResult } from "./expense-parser.ts";
import { extractNote, splitOutsideQuotes } from "./notes.ts";
import { parsePhase2Text } from "./phase2-text.ts";
import { allocateShares, splitValue, type SplitMethod } from "./splits.ts";
import { assertINRClause } from "./currency.ts";

export type SplitIntent = {
  kind: "shared"; date: string; amount: string; description: string; note: string | null; payer: string | null;
  method: SplitMethod; participants: { name: string | null; value: string }[]; target?: string; count?: number; groupCandidate?: string;
  category?: { id: string; name: string }; categoryTail?: string; categoryCheck?: string;
};
export type DebtIntent = { kind: "lend" | "borrow" | "receive" | "repay"; date: string; person: string; amount: string; note: string | null };
export type FinancialIntent = SplitIntent | DebtIntent | { kind: "settle" | "balance"; person: string; note: string | null };
const self = /^(?:i|me|myself)$/iu;
const money = "(₹?\\s*\\d[\\d,]*(?:\\.\\d+)?)";
const financialWords = /\b(?:split|borrow(?:ed|ing)?|lent|lend(?:ing)?|repay(?:ment|ing)?|repaid|returned|settle(?:ment)?|balance|paid\s+me|i\s+paid|owes?|owed)\b/iu;
const personName = (name: string) => self.test(name.trim()) ? null : name.trim();

function names(text: string) {
  return text.split(/,(?!\d)\s*(?:and\s+)?|\s+and\s+/iu).map(s => s.trim());
}

function validate(intent: FinancialIntent): FinancialIntent {
  if (intent.kind !== "shared") {
    if (!intent.person.trim() || [...intent.person].length > 80 || self.test(intent.person)) throw Error("Choose another person's saved name or alias.");
    return intent;
  }
  if (!intent.description || [...intent.description].length > 200) throw Error("Use a description of at most 200 characters.");
  if (intent.count !== undefined && (intent.count < 2 || intent.count > 20)) throw Error("Split count must be between two and twenty including Me.");
  if (intent.target) {
    if ([...intent.target].length > 80) throw Error("Check the group or contact name.");
    return intent;
  }
  const participants = intent.participants;
  if (participants.length < 2 || participants.length > 20 || !participants.some(p => p.name === null)
    || participants.some(p => p.name !== null && (!p.name || [...p.name].length > 80))
    || new Set(participants.map(p => p.name === null ? "self" : normalizeLabel(p.name))).size !== participants.length) {
    throw Error("Choose two to twenty unique participants, including Me.");
  }
  if (intent.count !== undefined && intent.count !== participants.length) throw Error("Split count must include Me and match the named participants.");
  // Two aliases may refer to one payer; the resolver checks participant IDs later.
  if (intent.payer !== null && (!intent.payer.trim() || [...intent.payer].length > 80)) throw Error("Choose one payer name of at most 80 characters.");
  allocateShares(BigInt(intent.amount), intent.method, participants.map(p => BigInt(p.value)));
  return intent;
}

function allocations(text: string, method: SplitMethod) {
  return names(text).map(part => {
    const match = /^(.+?)\s+(₹?\s*\d[\d,]*(?:\.\d+)?)(%)?$/u.exec(part);
    if (!match || (method === "percent" && !match[3]) || (method !== "percent" && match[3])) throw Error("Give a value for every participant.");
    const value = method === "exact" ? (/^₹?\s*0+(?:\.0{1,2})?$/u.test(match[2]) ? "0" : parseGroupedMoney(match[2]).toString())
      : splitValue(method, match[2].trim()).toString();
    return { name: personName(match[1]), value };
  });
}

/** Extract only exact active categories. Trailing name collisions require directory clarification. */
function sharedCategory(text: string, context: CategoryContext) {
  let financial = text;
  let selected: SplitIntent["category"], categoryTail: string | undefined, categoryCheck: string | undefined;
  const choose = (label: string, required: boolean, mayBeName = false) => {
    const matches = categoryMatches(label, context);
    if (matches.length === 1) {
      if (selected) throw Error("Choose one explicit shared category.");
      selected = { id: matches[0].id, name: matches[0].name };
      return true;
    }
    const suspicious = resemblesCategory(label, context)
      || context.categories.some(c => c.archived && [c.name, ...c.aliases].some(n => normalizeLabel(n) === normalizeLabel(label)));
    if (mayBeName && matches.length === 0 && suspicious) { categoryCheck = label; return false; }
    if (required || matches.length > 1 || suspicious) {
      throw Error("Clarify the shared category; choose one active category name or alias.");
    }
    return false;
  };
  const pipe = financial.split("|");
  if (pipe.length > 1) {
    if (pipe.length !== 2) throw Error("For a shared expense use one | category, then an optional : note.");
    choose(pipe[1].trim(), true); financial = pipe[0].trim();
  }
  const marker = /\s+split\s+/iu.exec(financial);
  if (marker) {
    const before = financial.slice(0, marker.index), comma = before.lastIndexOf(",");
    if (comma >= 0 && choose(before.slice(comma + 1).trim(), false)) {
      financial = before.slice(0, comma).trim() + financial.slice(marker.index);
    }
    const last = financial.lastIndexOf(",");
    const splitAt = /\s+split\s+/iu.exec(financial)!.index;
    // An explicit pipe/before-split category makes every tail token a participant.
    if (last > splitAt && !selected) {
      const label = financial.slice(last + 1).trim();
      // A complete allocation belongs to the explicit method, even if its
      // name/value happens to match a saved category (for example Food 1).
      const allocation = /\bsplit\s+(?:exact|percent|weights)\s/iu.test(financial)
        && /^.+\s+₹?\s*\d[\d,]*(?:\.\d+)?%?$/u.test(label);
      if (!allocation && choose(label, false, true)) { categoryTail = label; financial = financial.slice(0, last).trim(); }
    }
  }
  return { financial, ...(selected ? { category: selected } : {}), ...(categoryTail ? { categoryTail } : {}), ...(categoryCheck ? { categoryCheck } : {}) };
}

export function parseFinancialIntent25(input: string, instant: Date, context: CategoryContext = defaultCategoryContext): ParseResult<FinancialIntent> | null {
  try {
    if(input.trim().startsWith('/'))return null;
    const pieces=splitOutsideQuotes(input,c=>c===';'||c==='\n');
    if(pieces.length>1){
      if(pieces.some(piece=>parseFinancialIntent25(piece,instant,context)!==null))throw Error('Send one split or debt action at a time.');
      return null;
    }
    const extracted = extractNote(input.trim());
    const note = extracted.note;
    const rawFinancial=extracted.financial;
    let text = rawFinancial, date = localDate(instant);
    const prefix = /^(today|yesterday|\d{4}-\d{2}-\d{2})\s+/iu.exec(text);
    if (prefix) {
      const day = prefix[1].toLowerCase();
      date = day === "today" ? date : day === "yesterday" ? localDate(new Date(instant.valueOf() - 86400000)) : day;
      if (!isCalendarDate(date)) throw Error("Use a valid date.");
      text = text.slice(prefix[0].length);
    }
    const head = new RegExp("^(?:paid\\s+)?" + money + "\\s+(.+)$", "iu").exec(text);
    const allocationTail = head?.[2].includes(",") ? head[2].slice(head[2].indexOf(",") + 1) : "";
    const possibleExact = allocationTail !== "" && names(allocationTail).some(part => /^.+\s+₹?\s*\d[\d,]*(?:\.\d+)?$/u.test(part));
    if (!financialWords.test(rawFinancial) && !possibleExact) return null;
    if (pieces.length !== 1) throw Error("Send one split or debt action at a time.");
    const read = /^(settle|balance)\s+(.+)$/iu.exec(text);
    if (read) { assertINRClause(rawFinancial); return { status: "valid", value: validate({ kind: read[1].toLowerCase() as "settle" | "balance", person: read[2].trim(), note }) }; }
    // Amount/preposition forms bind the complete recipient before shared syntax.
    for(const [pattern,kind]of [
      [new RegExp('^I paid\\s+'+money+'\\s+to\\s+(.+)$','iu'),'repay'],
      [new RegExp('^I lent\\s+'+money+'\\s+to\\s+(.+)$','iu'),'lend'],
      [new RegExp('^(?:I )?borrowed\\s+'+money+'\\s+from\\s+(.+)$','iu'),'borrow'],
      [new RegExp('^I (?:returned|repaid)\\s+'+money+'\\s+to\\s+(.+)$','iu'),'repay'],
    ] as const){const match=pattern.exec(text);if(match){assertINRClause(rawFinancial);return {status:'valid',value:validate({kind,date,person:match[2].trim(),amount:parseGroupedMoney(match[1]).toString(),note})};}}
    // A numeric purchase cannot become a debt merely because a participant's
    // saved name ends with borrowed/returned/paid me. Ambiguous numeric-leading
    // recipients can use the explicit amount/preposition forms above.
    const purchase=new RegExp('^(?:(?:.{1,80}?)\\s+paid\\s+|paid\\s+)?'+money+'\\s+','iu').test(text);
    let legacy;
    try { legacy = parsePhase2Text(rawFinancial, instant); }
    catch { /* Try the approved shortcut grammars, never the personal route. */ }
    const debtCandidates:DebtIntent[]=[];
    if (!purchase && legacy && legacy.kind!=='shared') {
        assertINRClause(rawFinancial);
        debtCandidates.push({ ...legacy, amount: legacy.amount.toString(), note });
    }
    if(!purchase)for (const [pattern, kind, nameFirst] of [
      [new RegExp("^lent\\s+(.+?)\\s+" + money + "$", "iu"), "lend", true],
      [new RegExp("^(.+?)\\s+borrowed\\s+" + money + "$", "iu"), "lend", true],
      [new RegExp("^borrowed\\s+" + money + "\\s+from\\s+(.+)$", "iu"), "borrow", false],
      [new RegExp("^repaid\\s+(.+?)\\s+" + money + "$", "iu"), "repay", true],
      [new RegExp("^(.+?)\\s+paid me\\s+" + money + "$", "iu"), "receive", true],
      [new RegExp("^I paid\\s+(.+?)\\s+"+money+"$","iu"), "repay", true],
    ] as const) {
      const match = pattern.exec(text);
      if (match) { assertINRClause(rawFinancial); debtCandidates.push({ kind, date, person: match[nameFirst ? 1 : 2].trim(), amount: parseGroupedMoney(match[nameFirst ? 2 : 1]).toString(), note }); }
    }
    const debts=new Map(debtCandidates.map(d=>[JSON.stringify([d.kind,normalizeLabel(d.person),d.amount]),d]));
    if(debts.size>1)throw Error('Clarify the recipient and direction. Use an explicit amount/preposition form such as I paid 100 to NAME, I lent 100 to NAME, or borrowed 100 from NAME. Nothing was saved.');
    if(debts.size===1)return {status:'valid',value:validate([...debts.values()][0])};
    // Recipient roles take precedence over category syntax inside saved names.
    const categoryInfo=/\bsplit\b/iu.test(rawFinancial)?sharedCategory(rawFinancial,context):{financial:rawFinancial};
    const {financial,...category}=categoryInfo;
    assertINRClause(financial);
    text=prefix?financial.slice(prefix[0].length):financial;
    try{legacy=parsePhase2Text(financial,instant);}catch{legacy=null;}
    if(legacy?.kind==='shared')return {status:'valid',value:validate({...legacy,...category,amount:legacy.amount.toString(),note,method:'equal',participants:legacy.participants.map(name=>({name,value:'1'}))})};
    let payer: string | null = null;
    let paid = /^(.+?)\s+paid\s+(?=₹?\s*\d)/iu.exec(text);
    if(paid&&new RegExp('^'+money+'\\s+','iu').test(text.replace(/^paid\s+/iu,''))){
      if(/\bsplit\b/iu.test(paid[1])||paid[1].includes(','))paid=null;
      else throw Error('Clarify the payer or description. Start with Me paid, or use a saved non-numeric payer alias. Nothing was saved.');
    }
    if (paid) { payer = personName(paid[1]); text = text.slice(paid[0].length); }
    else text = text.replace(/^paid\s+/iu, "");
    const split = new RegExp("^" + money + "\\s+(.+?)\\s+split\\s+(.+)$", "iu").exec(text);
    if (split) {
      const amount = parseGroupedMoney(split[1]).toString(), description = split[2].trim();
      let tail = split[3].trim();
      const methodPrefix = /^(exact|percent|weights)\s+/iu.exec(tail);
      if (methodPrefix) {
        const method = methodPrefix[1].toLowerCase() as "exact" | "percent" | "weights";
        return { status: "valid", value: validate({ kind: "shared", ...category, date, amount, description, note, payer, method,
          participants: allocations(tail.slice(methodPrefix[0].length), method) }) };
      }
      const countPrefix = /^(\d{1,2})\s+with\s+/iu.exec(tail);
      let count: number | undefined;
      if (countPrefix) { count = Number(countPrefix[1]); tail = tail.slice(countPrefix[0].length); }
      const list = names(tail).map(personName);
      if (list.length === 1 && list[0] !== null) return { status: "valid", value: validate({ kind: "shared", ...category, date, amount, description, note, payer,
        method: "equal", participants: [], target: list[0], ...(count === undefined ? {} : { count }) }) };
      if (!list.includes(null)) list.unshift(null);
      return { status: "valid", value: validate({ kind: "shared", ...category, date, amount, description, note, payer, method: "equal",
        participants: list.map(name => ({ name, value: "1" })), ...(tail.length <= 80 ? { groupCandidate: tail } : {}), ...(count === undefined ? {} : { count }) }) };
    }
    const exact = new RegExp("^" + money + "\\s+([^,]+),\\s*(.+)$", "iu").exec(text);
    if (exact) return { status: "valid", value: validate({ kind: "shared", date, amount: parseGroupedMoney(exact[1]).toString(), description: exact[2].trim(), note,
      payer, method: "exact", participants: allocations(exact[3], "exact") }) };
    throw Error("Clarify the person, payer and amounts. For example: lent Rahul 500 or 900 dinner split Rahul, Karan.");
  } catch (error) {
    return { status: error instanceof Error&&error.message.startsWith('Only INR')?'invalid':"ambiguous", message: error instanceof Error ? error.message : "Clarify this financial action." };
  }
}
