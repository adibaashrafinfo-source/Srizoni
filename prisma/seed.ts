import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // The admin password is never hardcoded. Set SEED_ADMIN_PASSWORD for this
  // run only, or use scripts/create-admin.mjs to create the admin instead.
  const seedPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!seedPassword || seedPassword.length < 8) {
    throw new Error("Set SEED_ADMIN_PASSWORD (min 8 chars) before running the seed.");
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@yourdomain.com";
  const adminPass = await bcrypt.hash(seedPassword, 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { name: "Admin", email: adminEmail, passwordHash: adminPass, role: "ADMIN" },
  });

  const category = await prisma.category.upsert({
    where: { slug: "general" },
    update: {},
    create: { name: "General", slug: "general" },
  });

  console.log(`Seeded admin user (${adminEmail}) and 1 category.`);
}

main().finally(() => prisma.$disconnect());
