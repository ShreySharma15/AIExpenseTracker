import { Suspense } from "react";
import {
  DestinationSkeleton,
  destinationHeading,
} from "@/components/stash/destination-skeleton";
import { RetainedForm } from "@/components/stash/retained-form";
import { randomUUID } from "node:crypto";
import Link from "@/components/stash/pending-link";
import { QueryForm } from "@/components/stash/query-form";
import { ownerSession } from "@/lib/supabase/server";
import { saveCatalog } from "@/app/settings/actions";
import { CategoryIcon } from "@/components/stash/category-icon";
import { StyleForm } from "@/components/stash/people-managers";
import { SubmitButton } from "@/components/stash/submit-button";
import type { Query } from "@/domain/stash";
type Category = {
  id: string;
  name: string;
  builtin_key: string | null;
  archived_at: string | null;
  style_icon: string | null;
  style_color: string | null;
  aliases: string[];
};
export default async function Categories({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams;
  return (
    <Suspense
      key={JSON.stringify(query)}
      fallback={
        <DestinationSkeleton
          heading={destinationHeading(
            "/categories?" +
              new URLSearchParams(
                Object.entries(query).filter(
                  (e): e is [string, string] => typeof e[1] === "string",
                ),
              ),
          )}
        />
      }
    >
      <CategoriesContent searchParams={Promise.resolve(query)} />
    </Suspense>
  );
}
async function CategoriesContent({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const { db, owner } = await ownerSession(),
    query = await searchParams,
    { data, error } = await db.rpc("phase26_catalog", { p_owner: owner });
  if (error) throw Error("Category catalog unavailable");
  const categories = data.categories as Category[],
    q =
      typeof query.q === "string"
        ? query.q.toLocaleLowerCase("en-IN").slice(0, 80)
        : "",
    showArchived = query.archived === "true",
    visible = categories.filter(
      (c) =>
        (showArchived || !c.archived_at) &&
        (!q ||
          [c.name, ...c.aliases].some((s) =>
            s.toLocaleLowerCase("en-IN").includes(q),
          )),
    );
  return (
    <main key={[q, showArchived].join(":")} className="stack">
      <section>
        <p className="eyebrow">YOUR CATEGORIES, YOUR WORDS</p>
        <h2>Make Stash feel familiar</h2>
        <p className="muted">
          All 13 defaults keep their original identities, including renamed
          categories such as Flat. Changing a label never changes a past amount.
        </p>
      </section>
      {query.status && (
        <p className="notice" role="status">
          {query.status === "saved"
            ? "Category updated."
            : "Could not update. Check name uniqueness and active records; Other must remain available."}
        </p>
      )}
      <QueryForm
        key={[q, showArchived].join(":")}
        action="/categories"
        className="card directory-filters"
      >
        <label>
          Find category or alias
          <input name="q" defaultValue={q} maxLength={80} />
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            name="archived"
            value="true"
            defaultChecked={showArchived}
          />
          Include archived
        </label>
        <SubmitButton variant="outline">Search</SubmitButton>
      </QueryForm>
      <details className="card">
        <summary>Create custom category</summary>
        <RetainedForm action={saveCatalog} className="form-grid">
          <input type="hidden" name="op" value="add" />
          <input type="hidden" name="id" value={randomUUID()} />
          <label>
            Category name
            <input name="name" maxLength={80} required />
          </label>
          <SubmitButton>Create category</SubmitButton>
        </RetainedForm>
      </details>
      <div className="category-grid">
        {visible.map((c) => (
          <section className="card category-card" key={c.id}>
            <header className="section-heading">
              <div className="identity">
                <CategoryIcon
                  name={c.builtin_key ?? c.name}
                  icon={c.style_icon}
                  color={c.style_color}
                />
                <div>
                  <h3>{c.name}</h3>
                  <small>
                    {c.archived_at
                      ? "Archived"
                      : c.builtin_key
                        ? "Default category"
                        : "Custom category"}
                  </small>
                </div>
              </div>
              <Link
                className="text-link"
                href={"/transactions?category=" + c.id}
              >
                Spending →
              </Link>
            </header>
            <details>
              <summary>Names, aliases &amp; history</summary>
              <p className="muted">
                Known labels are retained for historical records and old
                commands. They are not separate categories.
              </p>
              <ul className="label-chips">
                {c.aliases.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
              {!c.archived_at && (
                <>
                  <RetainedForm action={saveCatalog} className="stack">
                    <input type="hidden" name="op" value="rename" />
                    <input type="hidden" name="id" value={c.id} />
                    <label>
                      Rename category
                      <input
                        name="name"
                        defaultValue={c.name}
                        maxLength={80}
                        required
                      />
                    </label>
                    <SubmitButton variant="outline">Save name</SubmitButton>
                  </RetainedForm>
                  <RetainedForm action={saveCatalog} className="stack">
                    <input type="hidden" name="op" value="alias" />
                    <input type="hidden" name="id" value={c.id} />
                    <label>
                      New category alias
                      <input name="name" maxLength={80} required />
                    </label>
                    <SubmitButton variant="outline">
                      Add category alias
                    </SubmitButton>
                  </RetainedForm>
                </>
              )}
              <small>
                Older name/alias changes have no recorded timestamp. Recorded
                transaction labels remain visible in transaction history.
              </small>
            </details>
            {!c.archived_at && (
              <details>
                <summary>Icon &amp; colour</summary>
                <StyleForm
                  kind="category"
                  id={c.id}
                  icon={c.style_icon}
                  color={c.style_color}
                />
              </details>
            )}
            {!c.archived_at && c.builtin_key !== "Other" && (
              <details>
                <summary>Archive category</summary>
                <p className="muted">
                  It stays in historical records and reports. New entries must
                  choose an active category.
                </p>
                <RetainedForm action={saveCatalog}>
                  <input type="hidden" name="op" value="archive" />
                  <input type="hidden" name="id" value={c.id} />
                  <SubmitButton variant="destructive">
                    Archive category
                  </SubmitButton>
                </RetainedForm>
              </details>
            )}
          </section>
        ))}
      </div>
      {!visible.length && (
        <p className="card empty">
          No matching categories. Clear the search or include archived
          categories.
        </p>
      )}
      <section className="card" id="learning">
        <h2>Category learning</h2>
        <p className="muted">
          A deliberate category correction teaches only that exact description.
          Explicit categories and exact active category/alias shorthand win.
          Forgetting a rule changes no historical record and uses no AI.
        </p>
        <ul className="learning-list">
          {(
            data.learning as {
              description_key: string;
              category_name: string;
              archived: boolean;
            }[]
          ).map((rule) => (
            <li key={rule.description_key}>
              <span>
                <strong>{rule.description_key}</strong>
                <small>
                  → {rule.category_name}
                  {rule.archived ? " (archived; not suggested)" : ""}
                </small>
              </span>
              <RetainedForm action={saveCatalog}>
                <input type="hidden" name="op" value="forget" />
                <input type="hidden" name="name" value={rule.description_key} />
                <SubmitButton variant="outline">Forget rule</SubmitButton>
              </RetainedForm>
            </li>
          ))}
        </ul>
        {!data.learning.length && (
          <p className="empty">No learned descriptions yet.</p>
        )}
      </section>
      <details className="card">
        <summary>Recent appearance history</summary>
        <ul className="data-list">
          {(
            data.appearance_history as {
              recorded_at: string;
              payload: { id: string; icon: string; color: string };
            }[]
          ).map((h, i) => (
            <li key={i}>
              <span>
                {categories.find((c) => c.id === h.payload.id)?.name ??
                  "Category"}
                <small>{h.recorded_at}</small>
              </span>
              <span>
                {h.payload.icon} · {h.payload.color}
              </span>
            </li>
          ))}
        </ul>
        {!data.appearance_history.length && (
          <p>No appearance changes recorded.</p>
        )}
      </details>
    </main>
  );
}
