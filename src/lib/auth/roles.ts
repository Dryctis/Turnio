
export const ROLES = ["SUPERADMIN", "OWNER", "MANAGER", "STAFF"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

/**
 * Tenant-scoped roles (domain frozen): OWNER | MANAGER | STAFF.
 * SUPERADMIN is platform-level and must NOT be stored in tenant_members.
 */
export const TENANT_ROLES = ["OWNER", "MANAGER", "STAFF"] as const;
export type TenantRole = (typeof TENANT_ROLES)[number];

export function isTenantRole(value: string): value is TenantRole {
  return (TENANT_ROLES as readonly string[]).includes(value);
}

/**
 * Privilege ranking: higher number = more privileges.
 * SUPERADMIN is platform-level; within a tenant, OWNER > MANAGER > STAFF.
 */
const ROLE_RANK: Record<Role, number> = {
  STAFF: 10,
  MANAGER: 20,
  OWNER: 30,
  SUPERADMIN: 100,
};

export function roleRank(role: Role): number {
  return ROLE_RANK[role];
}

export function hasAtLeastRole(userRole: Role, minimumRole: Role): boolean {
  return roleRank(userRole) >= roleRank(minimumRole);
}

export type RolePolicy =
  | { type: "anyAuthenticatedAdmin" } // any role in tenant
  | { type: "minRole"; min: Role }
  | { type: "anyOf"; roles: readonly Role[] };

export function rolePolicyAllows(policy: RolePolicy, userRole: Role): boolean {
  switch (policy.type) {
    case "anyAuthenticatedAdmin":
      return true;
    case "minRole":
      return hasAtLeastRole(userRole, policy.min);
    case "anyOf":
      return policy.roles.includes(userRole);
    default: {
      // Exhaustive check
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const _never: never = policy;
      return false;
    }
  }
}

/**
 * Common policies (router/page guards can import these).
 */
export const POLICIES = {
  ADMIN_ANY: { type: "anyAuthenticatedAdmin" } as const,
  ADMIN_MANAGER_UP: { type: "minRole", min: "MANAGER" } as const,
  ADMIN_OWNER_UP: { type: "minRole", min: "OWNER" } as const,
  ADMIN_STAFF_ONLY: { type: "anyOf", roles: ["STAFF"] as const } as const,
} satisfies Record<string, RolePolicy>;