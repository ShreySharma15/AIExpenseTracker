// Isolated synthetic presentation records only. No environment/provider imports.
import { randomUUID } from "node:crypto";
export async function seedPhase262Fixture(db, owner, today) {
  const call = async (name, args) =>
    (
      await db.query(
        `select public.${name}(${args.map((_, i) => "$" + (i + 1)).join(",")}) v`,
        args,
      )
    ).rows[0].v;
  for (const [source, date, paise, description] of [
    ["old-a", "2024-03-15", "12500", "Fictional historic books"],
    ["old-b", "2025-07-08", "23500", "Fictional historic train"],
  ])
    await call("phase25_mutate", [
      owner,
      "phase262:" + source,
      "personal_add",
      JSON.stringify({
        items: [{ occurred_on: date, paise, description, category: "Other" }],
      }),
    ]);
  await call("phase25_mutate", [
    owner,
    "phase262:today:travel",
    "personal_add",
    JSON.stringify({
      items: [
        {
          occurred_on: today,
          paise: "650000",
          description: "Fictional holiday train booking",
          category: "Travel",
        },
      ],
    }),
  ]);
  const person = randomUUID();
  await db.query(
    "insert into public.people(id,owner_id,display_name,is_saved) values($1,$2,'Avery Quinn',true)",
    [person, owner],
  );
  for (const [key, kind, amount, description] of [
    ["a", "lend", "2000", "Fictional cafe advance"],
    ["b", "lend", "2500", "Fictional cab advance"],
    ["c", "borrow", "8000", "Fictional cinema ticket"],
    ["d", "borrow", "131000", "Fictional weekend booking"],
  ])
    await call("phase25_mutate", [
      owner,
      "phase262:net:" + key,
      kind,
      JSON.stringify({ date: today, amount, description, person }),
    ]);
  await call("notification_control", [
    owner,
    "preferences",
    JSON.stringify({
      enabled: true,
      pwa: true,
      telegram: true,
      financial_details: false,
      quiet:false,
    }),
  ]);
  return { scope: "FICTIONAL LOCAL ONLY; all providers mocked", person };
}
