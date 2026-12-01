export const telegramCommands = [
  { command: "/start", purpose: "Open Stash entry help.", example: "/start" },
  {
    command: "/help",
    purpose: "Show supported entry formats.",
    example: "/help",
  },
  {
    command: "/add",
    purpose: "Record a deterministic personal expense or batch.",
    example: "/add 12.50 tea | Food",
  },
  {
    command: "/edit",
    purpose:
      "Legacy direct personal correction; use the actual ID and current version.",
    example: "/edit ID VERSION YYYY-MM-DD 15 tea | Food",
  },
  {
    command: "/undo",
    purpose: "Legacy direct personal void; history is retained.",
    example: "/undo ID VERSION",
  },
  {
    command: "/last",
    purpose:
      "Browse five recent entries, search notes/descriptions or request a page.",
    example: "/last tea · /last page 2",
  },
  {
    command: "/value",
    purpose: "Answer an active Edit/choice prompt explicitly.",
    example: "/value 15.50",
  },
  {
    command: "/clear",
    purpose: "Clear a note when the bot requests a note value.",
    example: "/clear",
  },
  {
    command: "/cancel",
    purpose: "Close a pending input/review without a financial save.",
    example: "/cancel",
  },
  {
    command: "/today",
    purpose: "Show today’s personal spending and cash movements.",
    example: "/today",
  },
  {
    command: "/yesterday",
    purpose: "Show yesterday’s figures in India time.",
    example: "/yesterday",
  },
  { command: "/week", purpose: "Monday–Sunday report.", example: "/week" },
  { command: "/month", purpose: "Calendar-month report.", example: "/month" },
  {
    command: "/balance",
    purpose: "Gross debts by direction, optionally for a person/page.",
    example: "/balance Rahul · /balance page 2",
  },
  {
    command: "/people",
    purpose:
      "Search/manage contacts and aliases; every management change is reviewed.",
    example: "/people Rahul · /people page 2",
  },
  {
    command: "/groups",
    purpose: "Search/manage reusable groups; Me is included when splitting.",
    example: "/groups Roommates · /groups page 2",
  },
  {
    command: "/categories",
    purpose: "Browse/manage categories and exact-description learning.",
    example: "/categories",
  },
  {
    command: "/quota",
    purpose: "Actual AI usage, remaining requests and IST reset time.",
    example: "/quota",
  },
  {
    command: "/ai",
    purpose: "Explicit personal parsing with Gemini; review before saving.",
    example: "/ai I spent 250 on lunch today",
  },
];
export const telegramExamples = [
  {
    title: "Personal expenses & notes",
    lines: [
      "150 lunch",
      "lunch 150",
      "yesterday 80 auto",
      "200 bread, Groceries: bought for home",
      "10 food: biscuit",
      "150 lunch; 80 auto",
      '200 groceries: "bread; milk"; 80 auto: office',
      "/add 100 internet | Utilities | November coverage",
    ],
  },
  {
    title: "Contacts & aliases",
    lines: [
      "/people add Rahul",
      "/people rename Rahul | Rahul S",
      "/people alias Rahul S | R",
      "/people unalias Rahul S | R",
      "/people save Rahul S",
      "/people archive Rahul S",
    ],
  },
  {
    title: "Reusable groups",
    lines: [
      "/groups add Roommates | Rahul S, Karan",
      "/groups save Roommates | Rahul S, Karan",
      "/groups rename Roommates | Flatmates",
      "/groups archive Flatmates",
    ],
  },
  {
    title: "Shared expenses",
    lines: [
      "900 dinner split Rahul, Karan",
      "900 dinner split 3 with Rahul, Karan",
      "Rahul paid 900 dinner split me, Rahul, Karan",
      "1200 dinner split Roommates",
      "900 dinner split exact me 300, Rahul 400, Karan 200",
      "1000 dinner split percent me 50%, Rahul 30%, Karan 20%",
      "600 dinner split weights me 1, Rahul 2",
      "900 dinner split Rahul, Karan: birthday",
    ],
  },
  {
    title: "Loans, repayments & explicit netting",
    lines: [
      "lent Rahul 500: travel advance",
      "Rahul borrowed 500",
      "borrowed 400 from Rahul",
      "Rahul returned 200: cash",
      "Rahul paid me 200",
      "repaid Rahul 100",
      "balance Rahul",
      "settle Rahul",
    ],
  },
  {
    title: "Categories & learning",
    lines: [
      "/categories add Hobbies",
      "/categories rename Hobbies | Leisure",
      "/categories alias Leisure | hobby",
      "/categories archive Leisure",
      "/categories forget exact description",
    ],
  },
];
