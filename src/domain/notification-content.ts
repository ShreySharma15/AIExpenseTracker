import {
  genericNotification,
  spendingFacts,
  type NotificationPreferences,
  type NotificationType,
  type SpendingContext,
} from "./notifications.ts";
import { decimalPaise } from "./money.ts";
export const notificationTemplates = [
  {
    id: "normal-01",
    style: "normal",
    kind: "daily",
    tag: "general",
    text: "A small check-in keeps your ledger useful.",
  },
  {
    id: "normal-02",
    style: "normal",
    kind: "daily",
    tag: "general",
    text: "A minute for Stash, then back to your evening.",
  },
  {
    id: "normal-03",
    style: "normal",
    kind: "daily",
    tag: "general",
    text: "Ready for your daily expense check-in?",
  },
  {
    id: "normal-04",
    style: "normal",
    kind: "daily",
    tag: "general",
    text: "Your ledger is ready whenever you are.",
  },
  {
    id: "normal-05",
    style: "normal",
    kind: "daily",
    tag: "general",
    text: "Take a moment to record anything still on your mind.",
  },
  {
    id: "normal-06",
    style: "normal",
    kind: "daily",
    tag: "zero",
    text: "No entries recorded today. Check for anything you want to add.",
  },
  {
    id: "normal-07",
    style: "normal",
    kind: "daily",
    tag: "logged",
    text: "You have entries today. Check for anything still missing.",
  },
  {
    id: "normal-08",
    style: "normal",
    kind: "daily",
    tag: "food",
    text: "A quick food-spending check-in is ready.",
  },
  {
    id: "normal-09",
    style: "normal",
    kind: "weekly",
    tag: "general",
    text: "Your weekly spending check-in is ready.",
  },
  {
    id: "normal-10",
    style: "normal",
    kind: "weekly",
    tag: "general",
    text: "Make a little room for your weekly review.",
  },
  {
    id: "normal-11",
    style: "normal",
    kind: "weekly",
    tag: "general",
    text: "A clearer week starts with a quick look back.",
  },
  {
    id: "normal-12",
    style: "normal",
    kind: "weekly",
    tag: "general",
    text: "Review what is recorded, at your own pace.",
  },
  {
    id: "normal-13",
    style: "normal",
    kind: "weekly",
    tag: "up",
    text: "Your matched completed-day spending increased.",
  },
  {
    id: "normal-14",
    style: "normal",
    kind: "weekly",
    tag: "down",
    text: "Your matched completed-day spending decreased.",
  },
  {
    id: "normal-15",
    style: "normal",
    kind: "weekly",
    tag: "shopping",
    text: "Shopping appears in your weekly category review.",
  },
  {
    id: "normal-16",
    style: "normal",
    kind: "weekly",
    tag: "food",
    text: "Food appears in your weekly category review.",
  },
  {
    id: "normal-17",
    style: "normal",
    kind: "abnormal",
    tag: "high",
    text: "Your recorded spending crossed your check-in thresholds.",
  },
  {
    id: "normal-18",
    style: "normal",
    kind: "abnormal",
    tag: "high",
    text: "A higher-spending day deserves a quick review.",
  },
  {
    id: "normal-19",
    style: "normal",
    kind: "abnormal",
    tag: "high",
    text: "Something in your recorded spending is worth checking.",
  },
  {
    id: "normal-20",
    style: "normal",
    kind: "abnormal",
    tag: "high",
    text: "An unusual-spending check-in is ready.",
  },
  {
    id: "normal-21",
    style: "normal",
    kind: "daily",
    tag: "general",
    text: "One calm check-in before tomorrow.",
  },
  {
    id: "normal-22",
    style: "normal",
    kind: "weekly",
    tag: "general",
    text: "Your numbers are ready for a little perspective.",
  },
  {
    id: "normal-23",
    style: "normal",
    kind: "daily",
    tag: "general",
    text: "Keep the small details from slipping away.",
  },
  {
    id: "normal-24",
    style: "normal",
    kind: "weekly",
    tag: "zero",
    text: "Nothing is recorded this week yet. Review if needed.",
  },
  {
    id: "funny-01",
    style: "funny",
    kind: "daily",
    tag: "general",
    text: "Your ledger called. It would love a tiny update.",
  },
  {
    id: "funny-02",
    style: "funny",
    kind: "daily",
    tag: "general",
    text: "Plot twist: the tiny check-in is the whole task.",
  },
  {
    id: "funny-03",
    style: "funny",
    kind: "daily",
    tag: "general",
    text: "Give future-you one less receipt mystery.",
  },
  {
    id: "funny-04",
    style: "funny",
    kind: "daily",
    tag: "general",
    text: "A quick check-in, then back to the snacks.",
  },
  {
    id: "funny-05",
    style: "funny",
    kind: "daily",
    tag: "general",
    text: "Your memory has enough tabs open. Stash can hold this one.",
  },
  {
    id: "funny-06",
    style: "funny",
    kind: "daily",
    tag: "zero",
    text: "The ledger has a quiet day recorded. Your memory gets the final vote.",
  },
  {
    id: "funny-07",
    style: "funny",
    kind: "daily",
    tag: "logged",
    text: "Entries are in. Any expense hiding behind the sofa?",
  },
  {
    id: "funny-08",
    style: "funny",
    kind: "daily",
    tag: "food",
    text: "Your food category would like a quick cameo.",
  },
  {
    id: "funny-09",
    style: "funny",
    kind: "weekly",
    tag: "general",
    text: "Weekly review time. No spreadsheet cape required.",
  },
  {
    id: "funny-10",
    style: "funny",
    kind: "weekly",
    tag: "general",
    text: "Your week has numbers. Let us give them a storyline.",
  },
  {
    id: "funny-11",
    style: "funny",
    kind: "weekly",
    tag: "general",
    text: "A tiny financial weather report is ready.",
  },
  {
    id: "funny-12",
    style: "funny",
    kind: "weekly",
    tag: "general",
    text: "Your weekly ledger recap has entered the chat.",
  },
  {
    id: "funny-13",
    style: "funny",
    kind: "weekly",
    tag: "up",
    text: "The matched-day total took the stairs up this week.",
  },
  {
    id: "funny-14",
    style: "funny",
    kind: "weekly",
    tag: "down",
    text: "The matched-day total took a little breather.",
  },
  {
    id: "funny-15",
    style: "funny",
    kind: "weekly",
    tag: "shopping",
    text: "Shopping has a speaking role in this week’s review.",
  },
  {
    id: "funny-16",
    style: "funny",
    kind: "weekly",
    tag: "food",
    text: "Food made an appearance in this week’s category credits.",
  },
  {
    id: "funny-17",
    style: "funny",
    kind: "abnormal",
    tag: "high",
    text: "Your recorded spending just raised a polite eyebrow.",
  },
  {
    id: "funny-18",
    style: "funny",
    kind: "abnormal",
    tag: "high",
    text: "The ledger spotted a plot twist worth reviewing.",
  },
  {
    id: "funny-19",
    style: "funny",
    kind: "abnormal",
    tag: "high",
    text: "A bigger spending day has entered the chat.",
  },
  {
    id: "funny-20",
    style: "funny",
    kind: "abnormal",
    tag: "high",
    text: "Your thresholds rang the tiny check-in bell.",
  },
  {
    id: "funny-21",
    style: "funny",
    kind: "daily",
    tag: "general",
    text: "Receipts are not known for their storytelling. Give them a note.",
  },
  {
    id: "funny-22",
    style: "funny",
    kind: "weekly",
    tag: "general",
    text: "Roll the weekly credits, then enjoy your evening.",
  },
  {
    id: "funny-23",
    style: "funny",
    kind: "daily",
    tag: "general",
    text: "A tiny check-in beats an archaeological receipt dig.",
  },
  {
    id: "funny-24",
    style: "funny",
    kind: "weekly",
    tag: "zero",
    text: "This week’s ledger is quiet. Check before calling it a no-spend week.",
  },
  {
    id: "savage-01",
    style: "savage",
    kind: "daily",
    tag: "general",
    text: "Your memory is not a ledger. Give it backup.",
  },
  {
    id: "savage-02",
    style: "savage",
    kind: "daily",
    tag: "general",
    text: "Future-you cannot audit vibes. Log the details.",
  },
  {
    id: "savage-03",
    style: "savage",
    kind: "daily",
    tag: "general",
    text: "The receipts will not type themselves.",
  },
  {
    id: "savage-04",
    style: "savage",
    kind: "daily",
    tag: "general",
    text: "Main-character spending deserves supporting paperwork.",
  },
  {
    id: "savage-05",
    style: "savage",
    kind: "daily",
    tag: "general",
    text: "A quick check-in costs less effort than guessing later.",
  },
  {
    id: "savage-06",
    style: "savage",
    kind: "daily",
    tag: "zero",
    text: "Zero recorded entries is a fact. Zero actual spending is not a safe guess.",
  },
  {
    id: "savage-07",
    style: "savage",
    kind: "daily",
    tag: "logged",
    text: "You started logging. Finish the loose ends.",
  },
  {
    id: "savage-08",
    style: "savage",
    kind: "daily",
    tag: "food",
    text: "Food has a category. Let it have the right records.",
  },
  {
    id: "savage-09",
    style: "savage",
    kind: "weekly",
    tag: "general",
    text: "The week happened. The review can be short.",
  },
  {
    id: "savage-10",
    style: "savage",
    kind: "weekly",
    tag: "general",
    text: "Check the numbers before the memory writes fan fiction.",
  },
  {
    id: "savage-11",
    style: "savage",
    kind: "weekly",
    tag: "general",
    text: "Your weekly recap is ready. Excuses are optional.",
  },
  {
    id: "savage-12",
    style: "savage",
    kind: "weekly",
    tag: "general",
    text: "A little clarity beats a very confident guess.",
  },
  {
    id: "savage-13",
    style: "savage",
    kind: "weekly",
    tag: "up",
    text: "Matched-day spending went up. Review the facts before blaming the coffee.",
  },
  {
    id: "savage-14",
    style: "savage",
    kind: "weekly",
    tag: "down",
    text: "Matched-day spending went down. Keep the comparison honest.",
  },
  {
    id: "savage-15",
    style: "savage",
    kind: "weekly",
    tag: "shopping",
    text: "Shopping made the category list. The review awaits.",
  },
  {
    id: "savage-16",
    style: "savage",
    kind: "weekly",
    tag: "food",
    text: "Food made the category list. Numbers first, dramatic commentary later.",
  },
  {
    id: "savage-17",
    style: "savage",
    kind: "abnormal",
    tag: "high",
    text: "The thresholds noticed. Time for a factual check-in.",
  },
  {
    id: "savage-18",
    style: "savage",
    kind: "abnormal",
    tag: "high",
    text: "Recorded spending is unusually high. Denial is not a category.",
  },
  {
    id: "savage-19",
    style: "savage",
    kind: "abnormal",
    tag: "high",
    text: "A big recorded day deserves more than a shrug.",
  },
  {
    id: "savage-20",
    style: "savage",
    kind: "abnormal",
    tag: "high",
    text: "The ledger raised a flag, not a moral judgement.",
  },
  {
    id: "savage-21",
    style: "savage",
    kind: "daily",
    tag: "general",
    text: "Log it while the memory still has a warranty.",
  },
  {
    id: "savage-22",
    style: "savage",
    kind: "weekly",
    tag: "general",
    text: "Your numbers deserve a glance before another week of plot twists.",
  },
  {
    id: "savage-23",
    style: "savage",
    kind: "daily",
    tag: "general",
    text: "A minute now. Fewer mysteries later.",
  },
  {
    id: "savage-24",
    style: "savage",
    kind: "weekly",
    tag: "zero",
    text: "No entries this week. Verify that before declaring victory.",
  },
] as const;
function seed(value: string) {
  let n = 2166136261;
  for (const ch of value) n = Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0;
  return n;
}
export function notificationContent(
  p: NotificationPreferences,
  c: SpendingContext,
  types: NotificationType[],
  identity: string,
  recent: string[] = [],
) {
  const base = genericNotification(types, c.today),
    facts = spendingFacts(c, p);
  if (types.includes("test"))
    return {
      ...base,
      template: "explicit-test",
      image: undefined as string | undefined,
    };
  const kind = types.includes("weekly")
    ? "weekly"
    : types.includes("abnormal")
      ? "abnormal"
      : "daily";
  const candidates = notificationTemplates.filter(
    (t) =>
      (p.personality === "mixed" || t.style === p.personality) &&
      t.kind === kind &&
      (t.tag === "general" ||
        (p.financial_details &&
          ((t.tag === "high" && facts.abnormal) ||
            (t.tag === "zero" &&
              (kind === "weekly"
                ? facts.weekEntries === 0
                : facts.today.entries === 0)) ||
            (t.tag === "logged" && facts.today.entries > 0) ||
            (t.tag === "up" &&
              facts.change !== null &&
              BigInt(facts.change) > 0n) ||
            (t.tag === "down" &&
              facts.change !== null &&
              BigInt(facts.change) < 0n) ||
            (t.tag === "food" &&
              c.categories.some((x) => /food/i.test(x.name))) ||
            (t.tag === "shopping" &&
              c.categories.some((x) => /shopping/i.test(x.name)))))),
  );
  const fresh = candidates.filter((t) => !recent.includes(t.id));
  const pool = fresh.length ? fresh : candidates;
  const template = pool.length ? pool[seed(identity) % pool.length] : null;
  let body = template?.text ?? base.body;
  if (p.financial_details) {
    if (types.includes("daily"))
      body += ` Today: ₹${decimalPaise(facts.today.paise)}, ${facts.today.entries} recorded expense entries.`;
    if (types.includes("daily") && facts.enough && facts.baseline > 0n) {
      const current = BigInt(facts.today.paise) * BigInt(facts.baselineDays);
      body += ` Recorded today so far is ${current > facts.baseline ? "above" : current < facts.baseline ? "below" : "at"} your ${facts.baselineDays}-completed-calendar-day average.`;
    }
    if (types.includes("weekly")) {
      body += ` Week so far (${facts.weekStart}–${c.today}): ₹${decimalPaise(facts.week)}, ${facts.weekEntries} expense entries.`;
      if (facts.largest) body += ` Largest category: ${facts.largest}.`;
      body +=
        facts.change === null
          ? " Matched completed-day comparison unavailable."
          : ` Completed weekdays before today versus the same weekdays last week: ${BigInt(facts.change) > 0n ? "+" : ""}${facts.change}%.`;
    }
    if (types.includes("abnormal"))
      body += ` Today: ₹${decimalPaise(facts.today.paise)}. ${facts.enough ? `Baseline: ${facts.baselineDays} completed calendar days including recorded zero days.` : "Using your fixed cold-start threshold."}`;
    if (facts.today.entries === 0 && types.includes("daily"))
      body += " No recorded entries does not establish no actual spending.";
  }
  const image =
    p.images && seed(identity + ":image") % 100 < p.image_percent
      ? `/notification-art/${["tiny-checkin", "receipt-detective", "calm-ledger", "weekly-plot"][seed(identity + ":art") % 4]}.png`
      : undefined;
  return { ...base, body, template: template?.id ?? "generic-v1", image };
}
