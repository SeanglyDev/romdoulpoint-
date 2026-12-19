import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { consumeOtp } from "@/lib/otp";
import { hashPassword } from "@/lib/password";
import { AppError, handle, json, readJson } from "@/lib/http";

const Body = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  code: z.string().regex(/^\d{6}$/),
  password: z.string().min(8).max(72),
});

export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await readJson(req));
    if (!parsed.success) {
      throw new AppError("Check the code and use a password of at least 8 characters", 400);
    }
    const { email, code, password } = parsed.data;

    await consumeOtp(email, code, "reset");

    const user = await prisma.users.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    if (!user) throw new AppError("Invalid request", 400);

    await prisma.users.update({
      where: { id: user.id },
      data: {
        password_hash: await hashPassword(password),
        session_version: { increment: 1 }, // logs the user out on every device
        failed_login_attempts: 0,
        locked_until: null,
      },
    });
    return json({ ok: true });
  } catch (e) {
    return handle(e);
  }
}
