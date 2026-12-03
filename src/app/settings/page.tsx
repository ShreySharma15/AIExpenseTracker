import Link from "@/components/stash/pending-link";
import { MobileDetails } from "@/components/stash/mobile-details";
import {
  Tag,
  Download,
  Send,
  ShieldCheck,
  Smartphone,
  BookOpen,
  ChevronRight,
} from "lucide-react";
import { ownerSession } from "@/lib/supabase/server";
import { formatISTInstant } from "@/domain/reporting";
import {
  AppearanceControls,
  QuotaCountdown,
} from "@/components/stash/settings-controls";
import { Logout } from "@/components/stash/logout";
import { InstallStash } from "@/components/stash/install";
export default async function Settings() {
  const { db, owner } = await ownerSession(),
    result = await db.rpc("phase25_quota", { p_owner: owner });
  const quota = result.error
    ? null
    : (result.data as {
        used: number;
        remaining: number;
        limit: number;
        interval_seconds: number;
        reset_at: string;
      });
  const aiEnabled =
    process.env.GEMINI_DAILY_REQUEST_LIMIT === "10" &&
    process.env.AI_FREE_TIER_ONLY === "true" &&
    process.env.GEMINI_TEXT_MODEL === "gemini-3.5-flash-lite";
  return (
    <main className="settings-layout">
      <div className="settings-mobile">
        <section className="profile-hero">
          <span className="profile-avatar">S</span>
          <div>
            <h2>Your private Stash</h2>
            <p>One owner · INR · IST</p>
          </div>
        </section>
        <section className="card">
          <h2>Appearance &amp; privacy</h2>
          <AppearanceControls />
        </section>
        <section className="card settings-links">
          <h2>Categories &amp; learning</h2>
          <Link href="/categories">
            <Tag size={21} />
            <strong>Manage categories &amp; rules</strong>
            <ChevronRight size={18} />
          </Link>
        </section>
        <section className="card settings-links">
          <h2>Telegram &amp; AI</h2>
          <Link href="/notifications"><Smartphone size={21}/><strong>Smart notifications</strong><ChevronRight size={18}/></Link>
          <Link href="/telegram">
            <Send size={21} />
            <strong>Telegram bot &amp; commands</strong>
            <ChevronRight size={18} />
          </Link>
          <MobileDetails
            title={
              quota
                ? `AI usage · ${quota.remaining}/10 remaining`
                : "AI usage unavailable"
            }
          >
            {" "}
            <section className="card" id="mobile-ai-usage">
              <header className="section-heading">
                <h2>AI usage</h2>
                <span className="badge">Free tier only</span>
              </header>
              <p className="muted">
                Gemini 3.5 Flash-Lite · explicit Telegram <code>/ai</code> only
              </p>
              {quota ? (
                <>
                  <div className="quota-total">
                    <strong>{quota.used} / 10</strong>
                    <span>accepted requests today</span>
                  </div>
                  <progress
                    className="quota-progress"
                    max={10}
                    value={Math.min(10, quota.used)}
                    aria-label="Accepted AI requests used today"
                  />
                  <p>
                    {quota.remaining} requests remaining. Minimum{" "}
                    {quota.interval_seconds}-second spacing.
                  </p>
                  <p className="quota-reset">
                    Resets {formatISTInstant(quota.reset_at)}
                    <small>
                      <QuotaCountdown resetAt={quota.reset_at} />
                    </small>
                  </p>
                </>
              ) : (
                <p role="alert">
                  Usage unavailable. Refresh before sending an AI request.
                </p>
              )}
              <p className="notice">
                {aiEnabled
                  ? "The application policy is fixed at 10 accepted requests per day. No billing or model controls are exposed."
                  : "AI is paused in this environment. The policy remains 10 per day; manual entry works without AI."}
              </p>
              <details className="policy-details">
                <summary>Quota policy &amp; manual fallback</summary>
                <small>
                  Quota days follow Los Angeles midnight, shown above in IST
                  with daylight-saving changes. Accepted failed or cancelled
                  requests still count. At the cap, use manual entry until
                  reset; there is no paid fallback or model switch.
                </small>
              </details>
            </section>
          </MobileDetails>
        </section>
        <section className="card settings-links">
          <h2>Data &amp; recovery</h2>
          <Link href="/export">
            <Download size={21} />
            <strong>Export data</strong>
            <ChevronRight size={18} />
          </Link>
          <Link href="/help#recovery">
            <ShieldCheck size={21} />
            <strong>Backup &amp; recovery</strong>
            <ChevronRight size={18} />
          </Link>
        </section>
        <section className="card settings-links">
          <h2>Application &amp; account</h2>
          <Link href="/help">
            <BookOpen size={21} />
            <strong>Help &amp; guide</strong>
            <ChevronRight size={18} />
          </Link>
          <MobileDetails title="Install Stash">
            <div className="card">
              <InstallStash />
            </div>
          </MobileDetails>
          <MobileDetails title="About Stash & security">
            <div className="card">
              <p>Phase 2.6 · private expense workspace.</p>
              <p>
                Your existing owner account, Telegram identity and ledger remain
                the source of truth.
              </p>
              <p>
                Reports, category learning and search use no AI. Gemini stays
                Free-only,10/day,15-second spacing. No banking or money transfer
                is performed.
              </p>
            </div>
          </MobileDetails>
          <Logout />
        </section>
      </div>
      <div className="settings-desktop">
        <div className="stack">
          <section className="profile-hero">
            <span className="profile-avatar">S</span>
            <div>
              <h2>Your private Stash</h2>
              <p>One owner · INR · India Standard Time</p>
              <small>Personal spending, shared bills and clear balances.</small>
            </div>
          </section>
          <section className="card">
            <h2>Appearance &amp; privacy</h2>
            <AppearanceControls />
          </section>
          <section className="card" id="ai-usage">
            <header className="section-heading">
              <h2>AI usage</h2>
              <span className="badge">Free tier only</span>
            </header>
            <p className="muted">
              Gemini 3.5 Flash-Lite · explicit Telegram <code>/ai</code> only
            </p>
            {quota ? (
              <>
                <div className="quota-total">
                  <strong>{quota.used} / 10</strong>
                  <span>accepted requests today</span>
                </div>
                <progress
                  className="quota-progress"
                  max={10}
                  value={Math.min(10, quota.used)}
                  aria-label="Accepted AI requests used today"
                />
                <p>
                  {quota.remaining} requests remaining. Minimum{" "}
                  {quota.interval_seconds}-second spacing.
                </p>
                <p className="quota-reset">
                  Resets {formatISTInstant(quota.reset_at)}
                  <small>
                    <QuotaCountdown resetAt={quota.reset_at} />
                  </small>
                </p>
              </>
            ) : (
              <p role="alert">
                Usage unavailable. Refresh before sending an AI request.
              </p>
            )}
            <p className="notice">
              {aiEnabled
                ? "The application policy is fixed at 10 accepted requests per day. No billing or model controls are exposed."
                : "AI is paused in this environment. The policy remains 10 per day; manual entry works without AI."}
            </p>
            <details className="policy-details">
              <summary>Quota policy &amp; manual fallback</summary>
              <small>
                Quota days follow Los Angeles midnight, shown above in IST with
                daylight-saving changes. Accepted failed or cancelled requests
                still count. At the cap, use manual entry until reset; there is
                no paid fallback or model switch.
              </small>
            </details>
          </section>
        </div>
        <div className="stack">
          <section className="card settings-links">
            <h2>Your workspace</h2>
            <Link href="/notifications"><Smartphone size={21}/><span><strong>Smart notifications</strong><small>Privacy, channels, devices and delivery history</small></span><ChevronRight size={18}/></Link>
            {[
              [
                "/categories",
                "Categories & learning",
                "Names, aliases, icons and exact-description rules",
                Tag,
              ],
              [
                "/export",
                "Export data",
                "Private CSV, JSON and recovery guidance",
                Download,
              ],
              [
                "/telegram",
                "Telegram bot",
                "Open your bot and searchable command guide",
                Send,
              ],
              [
                "/help#recovery",
                "Backup & recovery",
                "Coverage, exclusions and secure storage",
                ShieldCheck,
              ],
              [
                "/help",
                "Help & guide",
                "Supported features and manual corrections",
                BookOpen,
              ],
            ].map(([href, title, subtitle, Icon]) => {
              const RowIcon = Icon as typeof Tag;
              return (
                <Link key={String(href)} href={String(href)}>
                  <span className="category-icon">
                    <RowIcon size={21} />
                  </span>
                  <span>
                    <strong>{String(title)}</strong>
                    <small>{String(subtitle)}</small>
                  </span>
                  <ChevronRight size={18} />
                </Link>
              );
            })}
          </section>
          <section className="card" id="install">
            <header className="section-heading">
              <h2>Install Stash</h2>
              <Smartphone size={23} />
            </header>
            <InstallStash />
          </section>
          <section className="card">
            <h2>About Stash</h2>
            <p>Phase 2.6 · private expense workspace</p>
            <p className="muted">
              Your existing owner account, Telegram identity and ledger remain
              the source of truth. No bank balance, payments, ads or premium
              features are invented.
            </p>
            <p className="muted">
              Model: gemini-3.5-flash-lite · Free tier only · 10/day · 15-second
              spacing. Reports, category learning and search use no AI.
            </p>
            <Logout />
          </section>
        </div>
      </div>
    </main>
  );
}
