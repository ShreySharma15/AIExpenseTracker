import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

/** Fresh in-memory PostgreSQL only. No environment files or hosted connections. */
export async function isolatedDatabase(owners: readonly string[] = [], through?: string) {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function auth.role() returns text language sql stable as $$ select current_setting('request.jwt.claim.role',true) $$;
      grant usage on schema auth to authenticated,service_role;`);
    const migrations = new URL("../../supabase/migrations/", import.meta.url);
    for (const file of (await readdir(migrations)).filter(f => f.endsWith(".sql") && (!through || f<=through)).sort()) {
      await db.exec(await readFile(new URL(file, migrations), "utf8"));
    }
    for (const owner of owners) await db.query("insert into auth.users values($1)", [owner]);
    return db;
  } catch (error) { await db.close(); throw error; }
}
