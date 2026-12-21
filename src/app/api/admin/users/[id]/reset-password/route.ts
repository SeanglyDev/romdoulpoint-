import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { AppError, handle, json, parseId, readJson } from "@/lib/http";

const Body = z.object({ password: z.string().min(8).max(72) });

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const hostname = new URL(req.url).hostname;
    if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1", "::1"].includes(hostname)) {
      throw new AppError("This password reset endpoint is available only on local development", 404);
    }
    const { id } = await context.params;
    const userId = parseId(id);
    const parsed = Body.safeParse(await readJson(req));
    if (!parsed.success) throw new AppError("Password must be 8-72 characters", 400);

    const result = await prisma.users.updateMany({
      where: { id: userId, role: "admin" },
      data: {
        password_hash: await hashPassword(parsed.data.password),
        session_version: { increment: 1 },
        failed_login_attempts: 0,
        locked_until: null,
      },
    });
    if (result.count === 0) throw new AppError("Admin user not found", 404);
    return json({ ok: true });
  } catch (e) {
    return handle(e);
  }
}
