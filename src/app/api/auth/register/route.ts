import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { issueOtp } from "@/lib/otp";
import { hashPassword } from "@/lib/password";
import { normalizePhone } from "@/lib/phone";
import { AppError, handle, json, readJson } from "@/lib/http";

const Body = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  phone: z.string().trim().optional(),
  password: z.string().min(8).max(72),
});

export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await readJson(req));
    if (!parsed.success) {
      throw new AppError("Check your name, email and password (at least 8 characters)", 400);
    }
    const { name, email, password } = parsed.data;

    const phone = normalizePhone(parsed.data.phone);
    if (phone === "invalid") throw new AppError("Invalid phone number", 400);

    const emailTaken = await prisma.users.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    if (emailTaken) throw new AppError("This email is already registered. Please log in.", 409);

    if (phone) {
      const phoneTaken = await prisma.users.findFirst({ where: { phone }, select: { id: true } });
      if (phoneTaken) throw new AppError("This phone number is already registered", 409);
    }

    await issueOtp(email, "register", {
      name,
      phone,
      password_hash: await hashPassword(password),
    });
    return json({ ok: true });
  } catch (e) {
    return handle(e);
  }
}