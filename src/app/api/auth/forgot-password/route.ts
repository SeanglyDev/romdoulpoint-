import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { issueOtp } from "@/lib/otp";
import { AppError, handle, json, readJson } from "@/lib/http";

const Body = z.object({ email: z.string().trim().toLowerCase().pipe(z.email()) });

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
      } catch (e) {
        if (!(e instanceof AppError && e.status === 429)) throw e;
      }
    }
    // Same answer whether or not the email exists
    return json({ ok: true });
  } catch (e) {
    return handle(e);
  }
}