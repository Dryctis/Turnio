// prisma/seed.ts
import { PrismaClient, TenantTemplate } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // DEV defaults (safe idempotent upsert)
  const devTenants = [
    { slug: "dev", template: TenantTemplate.BARBER },
    { slug: "demo", template: TenantTemplate.NAILS },
  ];

  for (const t of devTenants) {
    await prisma.tenant.upsert({
      where: { slug: t.slug },
      update: { template: t.template },
      create: { slug: t.slug, template: t.template },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
