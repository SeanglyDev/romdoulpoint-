import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guard";
import { normalizePhone } from "@/lib/phone";
import { handle, json } from "@/lib/http";

type Row = { id: bigint; member_code: string; name: string; email: string | null; phone: string | null };

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim();

    let rows: Row[];
    if (!q) {
      rows = await prisma.$queryRaw<Row[]>`
        SELECT id, member_code, name, email, phone FROM users
        WHERE role = 'customer' ORDER BY created_at DESC LIMIT 10`;
    } else {
      // "42" means M-0042
      const code = /^\d{1,6}$/.test(q) ? `M-${q.padStart(4, "0")}` : q.toUpperCase();
      const p = normalizePhone(q);
      const phone = p && p !== "invalid" ? p : null;
      rows = await prisma.$queryRaw<Row[]>`
        SELECT id, member_code, name, email, phone FROM users
        WHERE role = 'customer'
          AND (member_code = ${code}
            OR LOWER(email) = ${q.toLowerCase()}
            OR phone = ${phone}
            OR name ILIKE ${"%" + q + "%"})
        ORDER BY name LIMIT 10`;
    }

    const sums = await prisma.point_transactions.groupBy({
      by: ["user_id"],
      where: { user_id: { in: rows.map((r) => r.id) }, voided_at: null },
      _sum: { points: true },
    });
    const bal = new Map(sums.map((s) => [s.user_id.toString(), s._sum.points ?? 0]));
    return json({ members: rows.map((r) => ({ ...r, points: bal.get(r.id.toString()) ?? 0 })) });
  } catch (e) {
    return handle(e);
  }
}
