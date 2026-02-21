// src/lib/auth/tenant-membership-repo.ts
import { prisma } from "@/lib/db/prisma";

export type TenantRole = "OWNER" | "MANAGER" | "STAFF";

export type TenantMembershipRecord = {
  id: string;
  tenantId: string;
  authUserId: string;
  role: TenantRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export async function getTenantMembership(
  tenantId: string,
  authUserId: string
): Promise<TenantMembershipRecord | null> {
  const tId = tenantId?.trim();
  const uId = authUserId?.trim();
  if (!tId || !uId) return null;

  const membership = await prisma.tenantMember.findUnique({
    where: {
      tenantId_authUserId: {
        tenantId: tId,
        authUserId: uId,
      },
    },
    select: {
      id: true,
      tenantId: true,
      authUserId: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return membership ? (membership as TenantMembershipRecord) : null;
}

export async function requireTenantMembership(
  tenantId: string,
  authUserId: string
): Promise<TenantMembershipRecord> {
  const membership = await getTenantMembership(tenantId, authUserId);
  if (!membership) {
    const err = new Error("Tenant membership not found");
    (err as any).code = "TENANT_MEMBERSHIP_NOT_FOUND";
    throw err;
  }
  if (!membership.isActive) {
    const err = new Error("Tenant membership inactive");
    (err as any).code = "TENANT_MEMBERSHIP_INACTIVE";
    throw err;
  }
  return membership;
}
