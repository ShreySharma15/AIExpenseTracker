import "server-only";
import { botClient } from "@/lib/supabase/server";
import { reportEvent } from "@/server/monitoring";
import { telegramReply } from "./bot";
import { allowedTelegramUpdate, botId } from "./update";
import { deliverOutbox } from "./outbox";
import { phase25Enabled } from "@/server/phase25";

type Outcome = { result: "ok" | "retry" | "failed"; reply?: unknown; delay?: number };
type Job = {
  update_id: number; stage: "process" | "send"; payload: unknown; reply: unknown; lease_token: string; attempts: number;
};

async function deliver(raw: unknown): Promise<Outcome> {
  return deliverOutbox(raw,{chat:process.env.TELEGRAM_ALLOWED_CHAT_ID!,token:process.env.TELEGRAM_BOT_TOKEN!});
}

export async function processTelegramJobs(update?: number) {
  const bot = botId();
  if (!bot) throw new Error("Telegram configuration unavailable");
  const db = botClient();
  if(phase25Enabled()){
    const cleanup=await db.rpc("phase25_cleanup",{p_owner:process.env.APP_OWNER_USER_ID});
    if(cleanup.error){reportEvent("phase25_storage");throw new Error("Interaction cleanup unavailable");}
    const webCleanup=await db.rpc("phase26_web_cleanup",{p_owner:process.env.APP_OWNER_USER_ID});
    if(webCleanup.error){reportEvent("phase25_storage");throw new Error("Web review cleanup unavailable");}
  }
  let processed = 0;
  let failed = 0;
  const started = Date.now();
  for (let i = 0; i < 2 && Date.now() - started < 23_000; i++) {
    const { data, error } = await db.rpc("claim_telegram_job", { p_bot: bot, p_update: update ?? null });
    if (error) throw new Error("Telegram claim failed");
    const job = (data as Job[] | null)?.[0];
    if (!job) break;
    let outcome: Outcome;
    try {
      if (job.stage === "send") outcome = await deliver(job.reply);
      else {
        const payload = allowedTelegramUpdate(job.payload);
        outcome = payload ? { result: "ok", reply: await telegramReply(payload) } : { result: "failed" };
      }
    } catch {
      outcome = { result: "retry" };
    }
    const result = outcome.result === "retry" && job.attempts >= 4 ? "failed" : outcome.result;
    const finished = await db.rpc("finish_telegram_job", {
      p_bot: bot, p_update: job.update_id, p_lease: job.lease_token, p_result: result,
      p_reply: outcome.reply ?? null, p_delay: outcome.delay ?? 30 * 2 ** (job.attempts - 1),
    });
    if (finished.error || finished.data !== true) throw new Error("Telegram lease could not be finalized");
    if (result === "failed") {
      failed++;
      reportEvent("recovery_job_failed", { stage: job.stage, attempt: job.attempts });
    } else if (result === "retry") {
      reportEvent("recovery_job_retry", { stage: job.stage, attempt: job.attempts });
    }
    processed++;
  }
  return { processed, failed };
}
