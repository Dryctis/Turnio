// scripts/grant-tenant-member.ts
import { PrismaClient, TenantRole } from "@prisma/client";

type Args = {
  tenantSlug: string;
  authUserId: string;
  role: TenantRole;
  isActive: boolean;
};

function parseArgs(argv: string[]): Args {
  const kv: Record<string, string> = {};
  for (const raw of argv) {
    const idx = raw.indexOf("=");
    if (idx === -1) continue;
    const k = raw.slice(0, idx).trim();
    const v = raw.slice(idx + 1).trim();
    if (k) kv[k] = v;
  }

  const tenantSlug = (kv.tenantSlug ?? "").trim();
  const authUserId = (kv.authUserId ?? "").trim();
  const roleRaw = (kv.role ?? "").trim().toUpperCase();
  const isActiveRaw = (kv.isActive ?? "true").trim().toLowerCase();

  if (!tenantSlug) throw new Error("Missing required arg: tenantSlug");
  if (!authUserId) throw new Error("Missing required arg: authUserId");
  if (!roleRaw) throw new Error("Missing required arg: role (OWNER|MANAGER|STAFF)");

  const role = roleRaw as TenantRole;
  if (!["OWNER", "MANAGER", "STAFF"].includes(role)) {
    throw new Error(`Invalid role: ${roleRaw}. Expected OWNER|MANAGER|STAFF`);
  }

  const isActive = isActiveRaw === "true" || isActiveRaw === "1" || isActiveRaw === "yes";

  return { tenantSlug, authUserId, role, isActive };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const prisma = new PrismaClient();

  try {
    const tenant = await prisma.tenant.findUnique({
      where: { slug: args.tenantSlug },
      select: { id: true, slug: true },
    });

    if (!tenant) {
      throw new Error(`Tenant not found for slug: ${args.tenantSlug}`);
    }

    const member = await prisma.tenantMember.upsert({
      where: {
        tenantId_authUserId: {
          tenantId: tenant.id,
          authUserId: args.authUserId,
        },
      },
      update: {
        role: args.role,
        isActive: args.isActive,
      },
      create: {
        tenantId: tenant.id,
        authUserId: args.authUserId,
        role: args.role,
        isActive: args.isActive,
      },
      select: {
        id: true,
        tenantId: true,
        authUserId: true,
        role: true,
        isActive: true,
      },
    });

    console.log(
      JSON.stringify(
        {
          ok: true,
          tenant: { id: tenant.id, slug: tenant.slug },
          member,
        },
        null,
        2
      )
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
