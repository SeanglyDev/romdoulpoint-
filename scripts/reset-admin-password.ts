import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";
import { normalizePhone } from "../src/lib/phone";

const rl = createInterface({ input, output });
const phoneInput = await rl.question("Admin phone number: ");
const phone = normalizePhone(phoneInput);
if (!phone || phone === "invalid") {
  rl.close();
  throw new Error("Enter a valid phone number.");
}

const password = await rl.question("New password (8-72 characters): ");
rl.close();
if (password.length < 8 || password.length > 72) {
  throw new Error("Password must be 8-72 characters.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

try {
  const result = await prisma.users.updateMany({
    where: { phone, role: "admin" },
    data: {
      password_hash: await hashPassword(password),
      session_version: { increment: 1 },
      failed_login_attempts: 0,
      locked_until: null,
    },
  });

  if (result.count === 0) throw new Error("No admin account found for that phone number.");
  console.log("Admin password updated. Sign in with the new password.");
} finally {
  await prisma.$disconnect();
}
