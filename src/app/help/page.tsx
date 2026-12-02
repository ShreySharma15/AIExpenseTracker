import Link from "@/components/stash/pending-link";
import { ownerSession } from "@/lib/supabase/server";
export default async function Help() {
  await ownerSession();
  return (
    <main className="help-layout stack">
      <section className="card">
        <p className="eyebrow">STASH GUIDE</p>
        <h2>Start with one real purchase</h2>
        <p>
          Choose + → Personal expense. Enter the amount in rupees, description,
          category and date. Optional notes are separate from the description.
          Tap Review transaction to check the details; nothing is saved yet.
          Edit details keeps your inputs. Only Confirm transaction saves the
          purchase. Recent duplicates ask you to compare before choosing Save
          anyway.
        </p>
        <p>
          Or send <code>150 lunch</code> to your existing Telegram bot.{" "}
          <code>10 food: biscuit</code> keeps description “food”, note “biscuit”
          and chooses the exact active Food category. Prefer{" "}
          <code>10 biscuit, Food</code> when you want “biscuit” as the
          description.
        </p>
        <Link className="text-link" href="/telegram">
          All supported commands and natural formats →
        </Link>
      </section>
      <section className="card">
        <h2>Shared bills &amp; balances</h2>
        <p>
          Choose + → Shared expense. Include Me and the one payer. Pick people
          directly or use a saved group. Equal, exact rupee amounts, percentages
          totalling100 and positive integer weights all conserve the bill down
          to the last paise. Ties follow the displayed order: ₹1 Me/A/B →
          ₹0.34/₹0.33/₹0.33.
        </p>
        <p>
          Personal spending counts only your share; cash paid records the full
          bill when you pay. Lending, borrowing and repayments are cash/debt
          movements, not purchases. Gross “owed to you” and “you owe” stay
          separate; the net number is just a display.
        </p>
        <p>
          Settle up lets you receive/pay explicit debt allocations or
          deliberately net equal opposite debts with the same person. It does
          not transfer real money or forgive balances when you archive a
          person/group. For one displayed debt, entering a payment fills its
          allocation. For multiple debts, choose the allocations or explicitly
          use the full-outstanding shortcut; no FIFO or automatic netting is
          used.
        </p>
      </section>
      <section className="card">
        <h2>Correct an entry safely</h2>
        <ol className="plain-list">
          <li>Open Transactions and select the entry.</li>
          <li>
            Personal entries offer versioned Edit and confirmed Void. Voiding
            retains history.
          </li>
          <li>
            Shared entries can have note edits or a replacement bill. Choose an
            active category if its previous category was archived.
          </li>
          <li>
            Reverse linked repayments/settlements before voiding or replacing
            their source.
          </li>
          <li>
            If a review is stale, refresh/reselect current people, group
            membership and balances, then make a fresh review. Cancel does not
            save contacts or money.
          </li>
        </ol>
        <p>
          Never record both a full shared bill and your own share as a personal
          purchase: that would count your spending twice.
        </p>
      </section>
      <section className="card">
        <h2>Reading reports</h2>
        <p>
          Home shows its selected month. Transactions and Insights offer day,
          Monday–Sunday week, month, year and inclusive custom dates.
          Current-period averages use elapsed IST calendar days; completed
          periods use the whole period.
        </p>
        <p>
          Charts and reports use deterministic ledger arithmetic, not Gemini.
          Full bills, personal share, cash flow and outstanding debt are
          different measures. Group balances use actual group-linked source
          records and settlement allocations; matching names never create
          historical group attribution.
        </p>
        <p>
          Archived/voided history remains available through explicit filters.
          Zero means no matching recorded amount; an unavailable/error state
          does not mean zero.
        </p>
      </section>
      <section className="card" id="recovery">
        <h2>Backup, export &amp; privacy</h2>
        <p>
          Use Export for full private CSV/JSON or Reports for a filtered
          summary. Downloaded files show real values even if privacy mode masks
          the screen. Encrypt recovery files using the existing local backup
          tool; keep the archive and key separately off-device.
        </p>
        <p>
          The logical recovery export covers application data, not managed Auth
          credentials/sessions, Vault, Storage, Cron/platform settings, secrets
          or pending interactions. A same-owner-UUID recovery and isolated
          restore verification are required. Existing encrypted backups must be
          preserved.
        </p>
        <p>
          There is no destructive reset button. Correct mistakes with
          edits/replacements/voids and retain their history. Never restore over
          production merely to test a backup.
        </p>
        <Link className="text-link" href="/export">
          Private exports and complete backup scope →
        </Link>
      </section>
      <section className="card">
        <h2>Offline, installation &amp; sign out</h2>
        <p>
          The installed website needs internet for the ledger. Its public
          offline shell has no financial data, and it never queues offline
          writes. Reconnect and manually retry with the same request identity
          after checking the ledger.
        </p>
        <p>
          Use Settings for Light/Dark/System, amount privacy, installation
          guidance and Sign out. Signing out clears this browser’s auth cookies
          and loads the login screen. Other services/accounts are unchanged.
        </p>
      </section>
      <section className="card">
        <h2>Current limits</h2>
        <p>
          INR only, one owner, one payer per shared bill, at most20 participants
          and20 explicit settlement allocations per transaction. Notes:500
          Unicode characters. AI: approved Gemini model only, Free tier,10
          accepted/day,15-second spacing, Los Angeles midnight reset shown in
          IST.
        </p>
        <p>
          Not implemented: receipts, voice, bank integrations, real payments,
          multiple currencies/users, recurring bills, native Android APK/SMS or
          notification reading, AI reports/reconciliation, electricity
          meter/tariff logic or automated reminders. Phase3 has not started.
        </p>
        <p>
          Physical-phone installation, owner artwork/secondary-screen approval
          and hosted production release are separate verification gates. A local
          browser preview does not prove those completed.
        </p>
      </section>
    </main>
  );
}
