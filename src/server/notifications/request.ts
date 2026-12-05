import "server-only";

/** Pin mutations to the configured site AND the request's HTTP authority.
 * Origin is mandatory: fetch metadata, Referer and forwarded host are not proof.
 */
export function notificationRequest(request: Request, configuredUrl?: string) {
  let trusted: URL;
  try {
    trusted = new URL(configuredUrl ?? "");
    if (
      !["http:", "https:"].includes(trusted.protocol) ||
      trusted.username ||
      trusted.password
    )
      throw Error("invalid_origin_configuration");
  } catch {
    return {
      ok: false as const,
      status: 503,
      error: "Application origin unavailable.",
    };
  }
  let target: URL;
  try {
    const url = new URL(request.url),
      host = request.headers.get("host");
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      throw Error("invalid_target");
    // Host is the actual HTTP authority, unlike x-forwarded-host. Next may use
    // an internal hostname in request.url behind its loopback/proxy adapter.
    if (host && /[\s,@\\/#?]/u.test(host)) throw Error("invalid_host");
    target = host ? new URL(`${url.protocol}//${host}`) : url;
  } catch {
    return {
      ok: false as const,
      status: 403,
      error: "Same-origin JSON request required.",
    };
  }
  const origin = request.headers.get("origin");
  const mediaType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();
  if (
    origin !== trusted.origin ||
    origin !== target.origin ||
    mediaType !== "application/json"
  )
    return {
      ok: false as const,
      status: 403,
      error: "Same-origin JSON request required.",
    };
  return { ok: true as const, origin: trusted.origin };
}
