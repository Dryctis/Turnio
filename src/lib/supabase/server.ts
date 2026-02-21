// src/lib/supabase/server.ts

import "server-only";

import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { requireSupabasePublicEnv } from "@/lib/env";

/**
 * Creates a Supabase client bound to the current request's cookies.
 *
 * IMPORTANT:
 * - In newer Next.js versions, `cookies()` returns Promise<ReadonlyRequestCookies>.
 * - In Server Components, cookie mutation is not allowed; Supabase may try to set/clear cookies
 *   on auth events. We swallow those attempts here.
 * - Session refresh should be handled in middleware and/or route handlers where cookie mutation is permitted.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  if (typeof window !== "undefined") {
    // This module is server-only, but this guard helps catch accidental imports.
    throw new Error("createSupabaseServerClient() must be called on the server.");
  }

  const { url, anonKey } = requireSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },

      set(name: string, value: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value, ...options });
        } catch {
          // Likely running in a Server Component where cookie mutation is disallowed.
          // Session refresh must be handled in middleware/route handlers.
        }
      },

      remove(name: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value: "", ...options, maxAge: 0 });
        } catch {
          // Same rationale as set(): ignore in RSC contexts.
        }
      },
    },
  });
}

/**
 * Convenience alias (some teams prefer "get*" naming).
 */
export const getSupabaseServerClient = createSupabaseServerClient;
