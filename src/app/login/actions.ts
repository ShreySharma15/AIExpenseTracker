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
  try {
    // Best effort only: notification storage must never prevent owner logout.
    if(process.env.STASH_NOTIFICATIONS_ENABLED === "true") {
      const device=(await cookies()).get("stash-push-device")?.value;
      const user=await db.auth.getUser();
      if(device&&user.data.user&&user.data.user.id===process.env.APP_OWNER_USER_ID) {
        try {await db.rpc("notification_control",{p_owner:user.data.user.id,p_action:"revoke",p_value:{device}}).abortSignal(AbortSignal.timeout(2000));}catch{ /* Local browser unsubscribe is also attempted. */ }
      }
    }
    await db.auth.signOut({ scope: "local" });
  }
  catch { /* Local cookie removal still ends this browser session. */ }
  finally {
    const jar=await cookies();
    for(const cookie of jar.getAll())if(cookie.name.startsWith("sb-"))jar.delete(cookie.name);
    jar.delete("stash-push-device");
    revalidatePath("/","layout");
  }
  return true;
}
