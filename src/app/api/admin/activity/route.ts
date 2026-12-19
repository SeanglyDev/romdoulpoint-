import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guard";
import { handle, json } from "@/lib/http";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const n = Number(new URL(req.url).searchParams.get("limit") ?? 20);
    const limit = Math.min(Math.max(Number.isFinite(n) ? Math.floor(n) : 20, 1), 100);
    const rows = await prisma.$queryRaw`
      SELECT t.id, t.type, t.cups, t.points, t.created_at, t.voided_at,
             u.id AS member_id, u.member_code, u.name AS member_name, a.name AS admin_name
      FROM point_transactions t
      JOIN users u ON u.id = t.user_id
      JOIN users a ON a.id = t.admin_id
      ORDER BY t.created_at DESC
      LIMIT ${limit}`;
    return json({ activity: rows });
  } catch (e) {
    return handle(e);
  }
}