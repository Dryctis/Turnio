// src/lib/tenant/resolve-tenant-slug.ts

/**
 * Tenant slug resolution from request host.
 *
 * Security goals:
 * - Never accept multi-level subdomains as a slug (e.g., "a.b.tuapp.com") to avoid ambiguity.
 * - Enforce a conservative slug regex to prevent header/path injection patterns.
 * - Keep this file pure/testable (accept host + rootDomain).
 */

const DEFAULT_LOCALHOST_ROOT = "localhost";

// Conservative slug rules (lowercase only):
// - starts with [a-z0-9]
// - may contain hyphens in the middle
// - ends with [a-z0-9]
// - length 2..50 (reasonable default for SaaS slugs)
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/;

export type TenantSlugResult =
  | { slug: string; reason: "wildcard-root-domain" | "localhost" }
  | { slug: null; reason: "no-subdomain" | "invalid-host" | "invalid-slug" | "unmatched-domain" };

/**
 * Strip port from host header, normalize casing, and trim trailing dot.
 * Examples:
 * - "barber1.tuapp.com:3000" -> "barber1.tuapp.com"
 * - "BARBER1.TUAPP.COM" -> "barber1.tuapp.com"
 */
export function normalizeHost(rawHost: string): string {
  const host = rawHost.trim().toLowerCase();

  // x-forwarded-host may contain a comma-separated list (proxy chain); take the first.
  const first = host.split(",")[0]?.trim() ?? host;

  // Remove trailing dot (valid DNS form sometimes)
  const noTrailingDot = first.replace(/\.$/, "");

  // Strip port if present
  const withoutPort = noTrailingDot.replace(/:\d+$/, "");

  return withoutPort;
}

export function isValidTenantSlug(slug: string): boolean {
  if (!slug) return false;
  if (slug.length < 2 || slug.length > 50) return false;
  return SLUG_RE.test(slug);
}

/**
 * Resolve tenant slug from a normalized host and configured rootDomain.
 *
 * Supported forms:
 * - {slug}.{rootDomain}   => slug
 * - {slug}.localhost      => slug (dev)
 *
 * Not supported (returns null):
 * - rootDomain itself (tuapp.com)
 * - www.rootDomain (www.tuapp.com)
 * - multi-level subdomain (a.b.tuapp.com)
 * - unknown domains
 */
export function resolveTenantSlugFromHost(
  rawHost: string | null | undefined,
  rootDomain: string,
): TenantSlugResult {
  if (!rawHost) return { slug: null, reason: "invalid-host" };

  const host = normalizeHost(rawHost);

  if (!host) return { slug: null, reason: "invalid-host" };

  // If host equals rootDomain or "www.rootDomain", there's no tenant slug.
  if (host === rootDomain || host === `www.${rootDomain}`) {
    return { slug: null, reason: "no-subdomain" };
  }

  // Primary: wildcard under configured rootDomain
  const suffix = `.${rootDomain}`;
  if (host.endsWith(suffix)) {
    const sub = host.slice(0, -suffix.length);

    // Must be exactly one label (no dots)
    if (!sub || sub.includes(".")) return { slug: null, reason: "invalid-host" };
    if (!isValidTenantSlug(sub)) return { slug: null, reason: "invalid-slug" };

    return { slug: sub, reason: "wildcard-root-domain" };
  }

  // Dev convenience: allow slug.localhost even if rootDomain is "tuapp.com"
  // (Does not change production behavior because production host won't be localhost.)
  const localhostSuffix = `.${DEFAULT_LOCALHOST_ROOT}`;
  if (host.endsWith(localhostSuffix)) {
    const sub = host.slice(0, -localhostSuffix.length);
    if (!sub || sub.includes(".")) return { slug: null, reason: "invalid-host" };
    if (!isValidTenantSlug(sub)) return { slug: null, reason: "invalid-slug" };
    return { slug: sub, reason: "localhost" };
  }

  // If rootDomain itself is "localhost" (some setups), then also support slug.localhost via the main branch above.
  return { slug: null, reason: "unmatched-domain" };
}

/**
 * Convenience helper for Next.js request headers:
 * Prefer `host` if present; fall back to `x-forwarded-host`.
 *
 * Note: On Vercel, these are set by the platform. If self-hosting behind a proxy,
 * ensure your proxy sanitizes these headers.
 */
export function resolveTenantSlugFromHeaders(
  headers: Headers,
  rootDomain: string,
): TenantSlugResult {
  const host = headers.get("host") ?? headers.get("x-forwarded-host");
  return resolveTenantSlugFromHost(host, rootDomain);
}
