import { ownerSession } from "@/lib/supabase/server";
import { CommandGuide } from "@/components/stash/command-guide";
import { Send } from "lucide-react";
export default async function Telegram() {
  await ownerSession();
  return (
    <main className="stack">
      <section className="people-hero">
        <div>
          <p className="eyebrow">THE SAME BOT, A CLEARER WORKSPACE</p>
          <h2>Stash on Telegram</h2>
          <p>
            Owner-only private chat. Records information; never sends money.
          </p>
        </div>
        <a
          className="telegram-open"
          href="https://t.me/AIExpenseTeackerBot"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Send size={25} />
          <span>
            Open @AIExpenseTeackerBot
            <small>Existing spelling and bot identity preserved</small>
          </span>
        </a>
      </section>
      <section className="card">
        <h2>A few things to know</h2>
        <ul className="plain-list">
          <li>
            Clear personal expenses save immediately. Shared expenses, debts, AI
            drafts and management changes require review and Save.
          </li>
          <li>
            Use the actual saved names/aliases in examples. Unknown people
            require an explicit choice; Cancel creates no orphan contact.
          </li>
          <li>
            Batch limit: 12 entries and 1,000 characters. Notes allow 500
            Unicode characters. Quote a note containing semicolons or line
            breaks.
          </li>
          <li>
            Controls expire after 30 minutes. Use /last for fresh controls.
            Repeated Save/delivery cannot create an extra transaction.
          </li>
          <li>
            A similar personal purchase within five minutes warns before Save
            anyway. Compare the original and incoming notes.
          </li>
          <li>
            /ai is optional and consumes quota once accepted, including
            cancellation/failure. Manual entry, search and reports use no AI.
          </li>
          <li>
            Refreshing the website fetches new Telegram records. There is no
            group-chat collaboration or contact messaging.
          </li>
        </ul>
      </section>
      <section className="card">
        <h2>Commands &amp; examples</h2>
        <p className="muted">
          ID, VERSION and YYYY-MM-DD are placeholders. Editing your Telegram
          message does not edit an already saved transaction.
        </p>
        <CommandGuide />
      </section>
    </main>
  );
}
