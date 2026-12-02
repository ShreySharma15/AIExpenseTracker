import Link from "@/components/stash/pending-link";
import { Download, ShieldCheck } from "lucide-react";
import { ownerSession } from "@/lib/supabase/server";
import { csvScopes } from "@/domain/recovery";
export default async function Export() {
  await ownerSession();
  return (
    <main className="stack">
      <section>
        <p className="eyebrow">YOUR DATA, PRIVATELY</p>
        <h2>Export &amp; recovery</h2>
        <p className="muted">
          Downloads require your owner session and use private, no-store
          responses.
        </p>
      </section>
      <section className="notice">
        <strong>
          Downloads reveal actual amounts, even when screen privacy is on.
        </strong>
        <p>
          Save them in a secure private location. JSON/CSV downloads are not
          encrypted automatically. Never commit or share them publicly.
        </p>
      </section>
      <div className="export-grid">
        <section className="card">
          <header className="section-heading">
            <h2>Full recovery JSON</h2>
            <ShieldCheck size={24} />
          </header>
          <p>
            A consistent logical snapshot with ledger history, categories,
            contact/group identities, learning, notes, quota and permanent
            replay records. Includes checksums and table counts.
          </p>
          <a
            className="primary download-link"
            href="/api/phase25/export"
            download="stash-recovery.json"
          >
            <Download size={18} />
            Download full private JSON
          </a>
          <p className="muted">
            This is a full snapshot, not a filtered report or complete Supabase
            project backup.
          </p>
        </section>
        <section className="card">
          <h2>Filtered report CSV</h2>
          <p>
            Choose dates/category/person/group in Reports, then download the
            matching daily and category summaries. These summaries do not
            replace a recovery snapshot.
          </p>
          <Link className="secondary" href="/reports">
            Open filtered reports →
          </Link>
        </section>
      </div>
      <section className="card">
        <h2>Full CSV exports</h2>
        <p className="muted">
          Each scope exports that part of the full snapshot, including its
          relevant historical/void status. Text is escaped against spreadsheet
          formula injection.
        </p>
        <div className="export-scopes">
          {Object.keys(csvScopes).map((scope) => (
            <a
              key={scope}
              download={"stash-" + scope + ".csv"}
              href={
                "/api/phase25/export?" +
                new URLSearchParams({ format: "csv", scope })
              }
            >
              <Download size={18} />
              <span>{scope[0].toUpperCase() + scope.slice(1)}</span>
            </a>
          ))}
        </div>
      </section>
      <section className="card" id="recovery">
        <h2>Keep a recoverable backup</h2>
        <ol className="plain-list">
          <li>Download the full owner JSON into an ignored private folder.</li>
          <li>
            Use the repository’s existing free backup tool to encrypt it with a
            separately retained key.
          </li>
          <li>
            Run its isolated restore drill. It refuses to overwrite a nonempty
            target.
          </li>
          <li>
            Keep the encrypted archive and its key separately off-device.
            Existing encrypted backups remain valid recovery points.
          </li>
        </ol>
        <p>
          Managed Auth/passwords/sessions, Vault, Storage, Cron/platform
          settings and service credentials are not covered by the logical JSON.
          Recovery must preserve the same owner UUID and separately restore
          those settings. Native public-schema archives cover more database
          structure and operational state, but are still not a whole-project
          image.
        </p>
        <p>
          Unsaved Telegram/web reviews, callback/input tokens and queue leases
          are intentionally excluded from logical exports. Closed/saved
          permanent replay records and current AI quota are retained. Restore
          never refunds quota or authorizes replaying old messages.
        </p>
        <Link className="text-link" href="/help#recovery">
          Read backup &amp; correction guidance →
        </Link>
      </section>
    </main>
  );
}
