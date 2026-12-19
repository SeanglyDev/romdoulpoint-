import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { issueOtp } from "@/lib/otp";
import { AppError, handle, json, readJson } from "@/lib/http";

const Body = z.object({ email: z.string().trim().toLowerCase().pipe(z.email()) });

// Compatibility endpoint for password reset. New clients can use /forgot-password.
export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await readJson(req));
    if (!parsed.success) throw new AppError("Invalid email", 400);
    const { email } = parsed.data;

    const user = await prisma.users.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    if (user) {
      try {
        await issueOtp(email, "reset");
      } catch (error) {
        if (!(error instanceof AppError && error.status === 429)) throw error;
      }
    }
    return json({ ok: true });
  } catch (error) {
    return handle(error);
  }
}
