export function destinationHeading(href: string) {
  const url = new URL(href, "https://stash.invalid");
  if (url.pathname === "/people")
    return url.searchParams.has("person")
      ? "Contact details"
      : url.searchParams.has("group")
        ? "Group details"
        : "People & groups";
  if (url.pathname === "/transactions")
    return url.searchParams.has("detail")
      ? "Transaction details"
      : "Transactions";
  return (
    (
      {
        "/": "Home",
        "/insights": "Insights",
        "/categories": "Categories",
        "/reports": "Reports",
        "/settings": "Settings",
        "/notifications": "Smart notifications",
        "/add": "Add transaction",
      } as Record<string, string>
    )[url.pathname] ?? "Stash"
  );
}
export function DestinationSkeleton({
  heading = "Stash",
  opening = false,
}: {
  heading?: string;
  opening?: boolean;
}) {
  return (
    <section
      className="stack destination-skeleton"
      aria-busy="true"
      role="status"
      aria-label={(opening ? "Opening " : "Loading ") + heading}
    >
      <header>
        <p className="eyebrow">{opening ? "OPENING" : "LOADING"}</p>
        <h2>{heading}</h2>
        <p className="muted">Loading current records…</p>
      </header>
      <div className="metric-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card">
            <span className="skeleton skeleton-label" />
            <span className="skeleton skeleton-amount" />
          </div>
        ))}
      </div>
      <div className="card stack" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <div className="skeleton skeleton-row" key={i} />
        ))}
      </div>
    </section>
  );
}
