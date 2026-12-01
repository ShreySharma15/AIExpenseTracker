export const defaultCategories = [
  "Food", "Transport", "Groceries", "Utilities", "Shopping", "Health", "Other",
  "Rent & Housing", "Entertainment", "Subscriptions", "Education", "Personal Care", "Travel",
] as const;

export type Category = { id: string; name: string; aliases: string[]; archived?: boolean };
export type CategoryContext = { categories: readonly Category[]; learned?: Readonly<Record<string, string>> };
export const normalizeLabel = (text: string) => text.normalize("NFC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("en-IN");
export const defaultCategoryContext: CategoryContext = {
  categories: defaultCategories.map(name => ({ id: name, name, aliases: name === "Rent & Housing" ? ["rent", "housing"] : [] })),
};

const words: Readonly<Record<string, readonly string[]>> = {
  Food: ["milk tea", "lunch", "dinner", "breakfast", "tea", "coffee", "biryani", "snack", "snacks", "swiggy", "zomato"],
  Transport: ["auto", "bus", "petrol", "diesel", "uber", "ola", "metro", "train", "taxi", "cab", "fuel"],
  Groceries: ["groceries", "grocery", "milk", "vegetables", "fruits", "rice", "eggs", "bread"],
  Utilities: ["electricity bill", "water bill", "wifi", "internet", "recharge"],
  Shopping: ["shirt", "shoes", "clothes", "accessories"],
  Health: ["medicine", "doctor", "hospital", "pharmacy"],
  "Rent & Housing": ["house maintenance", "rent"], Entertainment: ["cinema", "movie", "games"],
  Subscriptions: ["netflix", "spotify"], Education: ["school fees", "course", "tuition"],
  "Personal Care": ["haircut", "salon"], Travel: ["hotel", "flight", "trip"],
};

export function categoryMatches(label: string, context: CategoryContext) {
  const target = normalizeLabel(label);
  return context.categories.filter(c => !c.archived && [c.name, ...c.aliases].some(n => normalizeLabel(n) === target));
}

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++) next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + Number(a[i] !== b[j])));
    row = next;
  }
  return row[b.length];
}

export function resemblesCategory(label: string, context: CategoryContext) {
  const target = normalizeLabel(label);
  return target.length >= 3 && target.length <= 80 && context.categories.some(c => !c.archived &&
    [c.name, ...c.aliases].some(n => distance(target, normalizeLabel(n)) <= (target.length < 5 ? 1 : 2)));
}

export function inferCategory(description: string, context: CategoryContext) {
  const text = normalizeLabel(description);
  const exact=categoryMatches(description,context);
  if(exact.length===1)return exact[0];
  if(exact.length>1)return undefined;
  const learned = context.categories.find(c => !c.archived && c.id === context.learned?.[text]);
  if (learned) return learned;
  const tokens = " " + text.replace(/[^\p{L}\p{N}]+/gu, " ") + " ";
  const scores = Object.entries(words).map(([name, terms]) => ({
    category: categoryMatches(name, context)[0],
    score: Math.max(0, ...terms.filter(t => tokens.includes(" " + t + " ")).map(t => t.split(" ").length)),
  })).filter(s => s.category && s.score > 0);
  const best = Math.max(0, ...scores.map(s => s.score));
  const winners = scores.filter(s => s.score === best);
  return winners.length === 1 ? winners[0].category : categoryMatches("Other", context)[0];
}
