import "server-only";

import type { User } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { getCurrentUser, requireCurrentUser, AuthRequiredError } from "@/lib/auth/session";
import type { Role, RolePolicy } from "@/lib/auth/roles";
import { rolePolicyAllows } from "@/lib/auth/roles";
import { requireTenantBySlug } from "@/lib/tenant/tenant-repo";
import { getTenantMembership } from "@/lib/auth/tenant-membership-repo";

export class ForbiddenError extends Error {
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export type AdminIdentity = {
  user: User;
  role: Role;
};

async function getTenantSlugFromInternalHeaders(): Promise<string | null> {
  const h = await headers();
  const slug = h.get("x-tenant-slug")?.trim() ?? "";
  return slug.length > 0 ? slug : null;
}

async function resolveRoleForCurrentTenant(user: User): Promise<Role> {
  const tenantSlug = await getTenantSlugFromInternalHeaders();
  if (!tenantSlug) notFound();

  const tenant = await requireTenantBySlug(tenantSlug);
  const membership = await getTenantMembership(tenant.id, user.id);

  if (!membership || !membership.isActive) {
    throw new ForbiddenError();
  }

  // TenantMember.role is constrained to OWNER|MANAGER|STAFF, which is a subset of Role.
  return membership.role as Role;
}

/**
 * Returns AdminIdentity if authenticated, otherwise null.
 */
export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const role = await resolveRoleForCurrentTenant(user);
  return { user, role };
}

/**
 * Requires an authenticated admin session and returns identity.
 * Throws AuthRequiredError if not authenticated.
 */
export async function requireAdminIdentity(): Promise<AdminIdentity> {
  const user = await requireCurrentUser();
  const role = await resolveRoleForCurrentTenant(user);
  return { user, role };
}

/**
 * Require a role policy (minRole / anyOf, etc).
 * Throws:
 * - AuthRequiredError (not logged in)
 * - ForbiddenError (logged in, but role doesn't satisfy policy)
 */
export async function requireRole(policy: RolePolicy): Promise<AdminIdentity> {
  const identity = await requireAdminIdentity();
  if (!rolePolicyAllows(policy, identity.role)) {
    throw new ForbiddenError();
  }
  return identity;
}

/**
 * Helper to detect whether an error is auth-related for consistent handling in layouts/pages.
 */
export function isAuthGuardError(err: unknown): err is AuthRequiredError | ForbiddenError {
  if (!err || typeof err !== "object") return false;
  const name = (err as { name?: string }).name;
  return name === "AuthRequiredError" || name === "ForbiddenError";
}