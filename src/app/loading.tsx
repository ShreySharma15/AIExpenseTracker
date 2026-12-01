export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading your workspace"
      className="loading-grid"
    >
      <div className="stack">
        <div className="skeleton loading-card" />
        <div className="skeleton loading-card" />
      </div>
      <div className="skeleton" style={{ minHeight: 450 }} />
      <span className="sr-only">
        Loading your Stash. No financial changes are being made.
      </span>
    </div>
  );
}
