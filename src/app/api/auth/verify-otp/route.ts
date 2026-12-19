import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { consumeOtp } from "@/lib/otp";
import { createSession } from "@/lib/session";
import { AppError, handle, json, readJson } from "@/lib/http";

const Body = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  code: z.string().regex(/^\d{6}$/),
});

type Payload = { name: string; phone: string | null; password_hash: string };

export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await readJson(req));
    if (!parsed.success) throw new AppError("Invalid email or code", 400);
    const { email, code } = parsed.data;

    const otp = await consumeOtp(email, code, "register");
    const p = otp.payload as Payload | null;
    if (!p) throw new AppError("Registration data missing. Please register again.", 400);

    try {
      const user = await prisma.users.create({
        data: {
          name: p.name,
          email,
          phone: p.phone,
          password_hash: p.password_hash,
        },
      });
      await createSession(user.id, user.role, user.session_version);
      return json({ ok: true, member_code: user.member_code });
    } catch (e) {
      if ((e as { code?: string }).code === "P2002") {
        throw new AppError("This email or phone number is already registered", 409);
      }
      throw e;
    }
  } catch (e) {
    return handle(e);
  }
}