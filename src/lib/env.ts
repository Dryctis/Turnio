// src/lib/env.ts

/**
 * Env helpers for Turnio (Next.js App Router).
 *
 * Design goals:
 * - Safe to import from both server & client for NEXT_PUBLIC_* values.
 * - Any server-only secret access (e.g., service role) is guarded.
 * - Fail-fast only when a specific "require*" helper is called.
 */

export class EnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EnvError";
  }
}

function readEnv(name: string): string | undefined {
  const v = process.env[name];
  if (typeof v !== "string") return undefined;
  const trimmed = v.trim();
  return trimmed.length ? trimmed : undefined;
}

function requireEnv(name: string): string {
  const v = readEnv(name);
  if (!v) {
    throw new EnvError(
      `Missing required env var: ${name}. Add it to .env.local (dev) or Vercel project env (prod).`,
    );
  }
  return v;
}

function normalizeRootDomain(input: string): string {
  const v = input.trim().toLowerCase();

  // Strip protocol if user accidentally provides it.
  const noProto = v.replace(/^https?:\/\//, "");

  // Strip any trailing path/port, keep only host.
  const hostOnly = noProto.split("/")[0] ?? noProto;

  // Remove leading dot(s), trailing dot(s)
  const cleaned = hostOnly.replace(/^\.+/, "").replace(/\.+$/, "");

  if (!cleaned || cleaned.includes(" ")) {
    throw new EnvError(
      `Invalid ROOT_DOMAIN value "${input}". Expected a hostname like "tuapp.com".`,
    );
  }

  return cleaned;
}

function assertValidUrl(name: string, value: string): string {
  try {
    // eslint-disable-next-line no-new
    new URL(value);
    return value;
  } catch {
    throw new EnvError(`Invalid URL in env var ${name}: "${value}".`);
  }
}

/**
 * Public (safe-to-expose) env.
 * These MUST be prefixed with NEXT_PUBLIC_ for Next.js client bundles.
 */
export const publicEnv = {
  // Root domain is safe to expose; used for canonical/host parsing in some client contexts if needed.
  ROOT_DOMAIN: normalizeRootDomain(
    readEnv("NEXT_PUBLIC_ROOT_DOMAIN") ?? readEnv("ROOT_DOMAIN") ?? "tuapp.com",
  ),

  SUPABASE_URL: readEnv("NEXT_PUBLIC_SUPABASE_URL"),
  SUPABASE_ANON_KEY: readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
} as const;

/**
 * Server-only env accessors.
 * These functions throw if called on the client to prevent accidental misuse.
 */
export function requireSupabasePublicEnv(): {
  url: string;
  anonKey: string;
} {
  const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const anonKey = requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  return {
    url: assertValidUrl("NEXT_PUBLIC_SUPABASE_URL", url),
    anonKey,
  };
}

export function getServerEnv(): {
  rootDomain: string;
} {
  return {
    rootDomain: publicEnv.ROOT_DOMAIN,
  };
}

export function requireSupabaseServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    throw new EnvError("SUPABASE_SERVICE_ROLE_KEY is server-only.");
  }
  // Optional for Plan A; required only when we implement privileged server tasks.
  return requireEnv("SUPABASE_SERVICE_ROLE_KEY");
}

/**
 * Convenience flags
 */
export const runtimeEnv = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  isProd: process.env.NODE_ENV === "production",
  isDev: process.env.NODE_ENV !== "production",
} as const;
