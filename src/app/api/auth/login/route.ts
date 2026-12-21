import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { DUMMY_HASH, verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { normalizePhone } from "@/lib/phone";
import { handle, json, readJson } from "@/lib/http";

const Body = z.object({ phone: z.string(), password: z.string().min(1).max(72), remember: z.boolean().optional() });
const WRONG_CREDENTIALS = { error: "Wrong phone number or password" };

export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await readJson(req));
    if (!parsed.success) return json(WRONG_CREDENTIALS, { status: 401 });
    const phone = normalizePhone(parsed.data.phone);
    const user = phone && phone !== "invalid"
      ? await prisma.users.findUnique({ where: { phone } })
      : null;

    if (user?.locked_until && user.locked_until > new Date()) {
      return json({ error: "Too many wrong attempts. Try again in 15 minutes." }, { status: 429 });
    }

    const ok = await verifyPassword(parsed.data.password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !user.password_hash || !ok) {
      if (user) {
        const failures = user.failed_login_attempts + 1;
        await prisma.users.update({
          where: { id: user.id },
          data: failures >= 5
            ? { failed_login_attempts: 0, locked_until: new Date(Date.now() + 15 * 60_000) }
            : { failed_login_attempts: failures },
        });
      }
      return json(WRONG_CREDENTIALS, { status: 401 });
    }

    await prisma.users.update({ where: { id: user.id }, data: { failed_login_attempts: 0, locked_until: null } });
    await createSession(user.id, user.role, user.session_version, parsed.data.remember ?? true);
    return json({ ok: true, role: user.role });
  } catch (e) {
    return handle(e);
  }
}
