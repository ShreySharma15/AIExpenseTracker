"use server";

import { redirect } from "next/navigation";
import { sessionClient } from "@/lib/supabase/server";
import {cookies} from "next/headers";
import {revalidatePath} from "next/cache";

export async function signIn(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || email.length > 254 || !password || password.length > 1024) redirect("/login?failed=1");
  const db = await sessionClient();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || data.user.id !== process.env.APP_OWNER_USER_ID) {
    if (data.session) await db.auth.signOut({ scope: "local" });
    redirect("/login?failed=1");
  }
  redirect("/");
}

export async function signOut() {
  await signOutForStash();
  redirect("/login");
}

export async function signOutForStash() {
  const db = await sessionClient();
  try { await db.auth.signOut({ scope: "local" }); }
  catch { /* Local cookie removal still ends this browser session. */ }
  finally {
    const jar=await cookies();
    for(const cookie of jar.getAll())if(cookie.name.startsWith("sb-"))jar.delete(cookie.name);
    revalidatePath("/","layout");
  }
  return true;
}
