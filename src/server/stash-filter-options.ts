import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
export async function stashFilterOptions(
  db: SupabaseClient,
  owner: string,
  selected: { person?: string; group?: string },
) {
  const [p, g] = await Promise.all([
    db.rpc("phase25_directory", {
      p_owner: owner,
      p_kind: "people",
      p_limit: 20,
      p_archived: true,
    }),
    db.rpc("phase25_directory", {
      p_owner: owner,
      p_kind: "groups",
      p_limit: 20,
      p_archived: true,
    }),
  ]);
  if (p.error || g.error) throw Error("Report filter options unavailable");
  const people = p.data.items.map(
      (x: { id: string; display_name: string }) => ({
        id: x.id,
        name: x.display_name,
      }),
    ),
    groups = g.data.items.map((x: { id: string; name: string }) => ({
      id: x.id,
      name: x.name,
    }));
  if (
    selected.person &&
    !people.some((p: { id: string }) => p.id === selected.person)
  ) {
    const r = await db
      .from("people")
      .select("id,display_name")
      .eq("owner_id", owner)
      .eq("id", selected.person)
      .maybeSingle();
    if (r.error) throw Error("Selected contact unavailable");
    if (r.data) people.push({ id: r.data.id, name: r.data.display_name });
  }
  if (
    selected.group &&
    !groups.some((g: { id: string }) => g.id === selected.group)
  ) {
    const r = await db
      .from("expense_groups")
      .select("id,name")
      .eq("owner_id", owner)
      .eq("id", selected.group)
      .maybeSingle();
    if (r.error) throw Error("Selected group unavailable");
    if (r.data) groups.push(r.data);
  }
  return { people, groups };
}
