// src/lib/tenant/tenant-repo.ts
import { prisma } from "@/lib/db/prisma";

export type TenantRecord = {
  id: string;
  slug: string;
  template: "BARBER" | "NAILS";
  createdAt: Date;
  updatedAt: Date;
};

export async function getTenantBySlug(slug: string): Promise<TenantRecord | null> {
  const normalized = slug.trim();
  if (!normalized) return null;

  const tenant = await prisma.tenant.findUnique({
    where: { slug: normalized },
    select: {
      id: true,
      slug: true,
      template: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return tenant ? (tenant as TenantRecord) : null;
}

export async function requireTenantBySlug(slug: string): Promise<TenantRecord> {
  const tenant = await getTenantBySlug(slug);
  if (!tenant) {
    const err = new Error("Tenant not found");
    (err as any).code = "TENANT_NOT_FOUND";
    throw err;
  }
  return tenant;
}
