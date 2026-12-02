// Read-only service/configuration checks; never generates AI or changes a webhook.
import {writeFile} from 'node:fs/promises';
let stage='local policy';
try{
 process.loadEnvFile('.env.local');const env=process.env;
 const requireValue=condition=>{if(!condition)throw Error('Read-only check failed');};
 requireValue(env.GEMINI_TEXT_MODEL==='gemini-3.5-flash-lite'&&env.GEMINI_DAILY_REQUEST_LIMIT==='10'&&env.AI_FREE_TIER_ONLY==='true');
 for(const name of ['CRON_SECRET','TELEGRAM_WEBHOOK_SECRET','TELEGRAM_BOT_TOKEN','APP_OWNER_USER_ID','SUPABASE_SECRET_KEY'])requireValue(!!env[name]);
 const project=env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/u,''),bot='https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN;
 async function get(url,headers={}){const response=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(15000)});requireValue(response.ok);return response.json();}
 const headers={apikey:env.SUPABASE_SECRET_KEY,...(env.SUPABASE_SECRET_KEY.startsWith('eyJ')?{Authorization:'Bearer '+env.SUPABASE_SECRET_KEY}:{})};
 stage='owner authentication configuration';
 const settings=await get(project+'/auth/v1/settings',{apikey:env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}),owner=await get(project+'/auth/v1/admin/users/'+env.APP_OWNER_USER_ID,headers);
 requireValue(settings.disable_signup===true&&settings.external?.email===true&&owner.id===env.APP_OWNER_USER_ID&&!!owner.email_confirmed_at);
 stage='Telegram configuration';
 const me=await get(bot+'/getMe'),chat=await get(bot+'/getChat?chat_id='+env.TELEGRAM_ALLOWED_CHAT_ID),webhook=await get(bot+'/getWebhookInfo');
 requireValue(me.ok&&me.result.is_bot&&me.result.username==='AIExpenseTeackerBot');
 requireValue(chat.ok&&chat.result.type==='private'&&String(chat.result.id)===env.TELEGRAM_ALLOWED_CHAT_ID&&String(chat.result.id)===env.TELEGRAM_ALLOWED_USER_ID);
 requireValue(webhook.ok&&webhook.result.url==='https://expensetracker-psi-bay.vercel.app/api/telegram/webhook'&&webhook.result.pending_update_count===0&&!webhook.result.last_error_message);
 stage='Gemini metadata only';const model=await get('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite',{'x-goog-api-key':env.GEMINI_API_KEY});requireValue(model.supportedGenerationMethods?.includes('generateContent'));
 await writeFile('private/phase26/release/final-readonly-services.json',JSON.stringify({checkedAt:new Date().toISOString(),ownerConfirmed:true,signupDisabled:true,telegramBotAndPrivateChatMatch:true,productionWebhookMatches:true,pendingTelegramUpdates:0,webhookLastError:false,localPolicy:{model:'gemini-3.5-flash-lite',freeOnly:true,dailyCap:10},geminiModelMetadata:true,liveGeneration:false,billingStatusEvidence:'Owner reconfirmed existing unbilled project; write-only deployed key is not independently read back. Actual hosted Settings verifies model/Free-only/10/15s. No billing configuration changed.'},null,2));
 console.log('PASS owner/signup, existing bot/private chat, exact production webhook with zero pending/no last error, local pinned Free-only cap10 and Gemini model metadata. No generation, configuration or financial mutation.');
}catch{console.error('Read-only services check failed at '+stage+'. No credentials, payloads, original records or raw provider errors logged.');process.exitCode=1;}
