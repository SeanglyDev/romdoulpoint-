import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { DUMMY_HASH, verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { handle, json, readJson } from "@/lib/http";

const Body = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(72),
});

export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await readJson(req));
    if (!parsed.success) return json({ error: "Wrong email or password" }, { status: 401 });
    const { email, password } = parsed.data;

    const user = await prisma.users.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });

    if (user?.locked_until && user.locked_until > new Date()) {
      return json({ error: "Too many wrong attempts. Try again in 15 minutes." }, { status: 429 });
    }

    // Always compare a hash, even if the user doesn't exist, so timing looks the same
    const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);

    if (!user || !user.password_hash || !ok) {
      if (user) {
        const n = user.failed_login_attempts + 1;
        await prisma.users.update({
          where: { id: user.id },
          data:
            n >= 5
              ? { failed_login_attempts: 0, locked_until: new Date(Date.now() + 15 * 60_000) }
              : { failed_login_attempts: n },
        });
      }
      return json({ error: "Wrong email or password" }, { status: 401 });
    }

    await prisma.users.update({
      where: { id: user.id },
      data: { failed_login_attempts: 0, locked_until: null },
    });
    await createSession(user.id, user.role, user.session_version);
    return json({ ok: true, role: user.role });
  } catch (e) {
    return handle(e);
  }
}
