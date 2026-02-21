// src/lib/auth/session.ts

import "server-only";

import type { User } from "@supabase/supabase-js";

import { getSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Get the current Supabase user for this request (server-side).
 * Returns null if not authenticated.
 */
export async function getCurrentUser(): Promise<User | null> {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  // If there's an error reading auth (e.g., misconfigured cookies), treat as unauthenticated.
  if (error) return null;
  return user ?? null;
}

/**
 * Convenience helper: boolean auth check.
 */
export async function isAuthenticatedAdmin(): Promise<boolean> {
  const user = await getCurrentUser();
  return !!user;
}

/**
 * Require an authenticated user (server-side).
 * Throws a typed error that guards/layouts can catch and turn into redirects.
 */
export class AuthRequiredError extends Error {
  constructor(message = "Authentication required") {
    super(message);
    this.name = "AuthRequiredError";
  }
}

export async function requireCurrentUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new AuthRequiredError();
  return user;
}
