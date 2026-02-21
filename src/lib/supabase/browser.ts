// src/lib/supabase/browser.ts

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { requireSupabasePublicEnv } from "@/lib/env";

let cachedClient: SupabaseClient | null = null;

/**
 * Browser-only Supabase client.
 *
 * Use cases:
 * - Admin login UI (email/password)
 * - Admin logout UI
 *
 * DO NOT use this for server-side data access. Use `getSupabaseServerClient()` instead.
 */
export function getSupabaseBrowserClient(): SupabaseClient {
  if (typeof window === "undefined") {
    throw new Error("getSupabaseBrowserClient() must be called in the browser.");
  }

  if (cachedClient) return cachedClient;

  const { url, anonKey } = requireSupabasePublicEnv();
  cachedClient = createBrowserClient(url, anonKey);
  return cachedClient;
}
