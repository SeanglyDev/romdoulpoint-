import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";
import { hashPassword } from "@/lib/password";
import { normalizePhone } from "@/lib/phone";
import { AppError, handle, json, readJson } from "@/lib/http";

const Body = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(1),
  password: z.string().min(8).max(72),
});

export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await readJson(req));
    if (!parsed.success) throw new AppError("Check your name, phone number and password (8-72 characters)", 400);
    const { name, password } = parsed.data;
    const phone = normalizePhone(parsed.data.phone);
    if (!phone || phone === "invalid") throw new AppError("Enter a valid phone number", 400);

    const existing = await prisma.users.findUnique({ where: { phone }, select: { id: true } });
    if (existing) throw new AppError("This phone number is already registered. Please log in.", 409);

    const user = await prisma.users.create({
      data: { name, phone, password_hash: await hashPassword(password) },
      select: { id: true, role: true, session_version: true, member_code: true },
    });
    await createSession(user.id, user.role, user.session_version);
    return json({ ok: true, member_code: user.member_code }, { status: 201 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return json({ error: "This phone number is already registered. Please log in." }, { status: 409 });
    }
    return handle(e);
  }
}
