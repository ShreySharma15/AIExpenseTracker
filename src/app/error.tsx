"use client";
import Link from "@/components/stash/pending-link";
export default function ErrorPage() {
  return (
    <main className="card">
      <h2>This view is unavailable</h2>
      <p role="alert">
        Check your connection and selected filters. No financial change was made
        by loading this view.
      </p>
      <div className="button-row">
        <button className="primary" onClick={() => window.location.reload()}>
          Try again
        </button>
        <Link href="/" className="secondary">
          Return home
        </Link>
      </div>
    </main>
  );
}
