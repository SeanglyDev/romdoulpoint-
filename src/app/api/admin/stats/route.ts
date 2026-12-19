import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guard";
import { handle, json } from "@/lib/http";

export async function GET() {
  try {
    await requireAdmin();
    // "Today" starts at midnight in Cambodia time, not UTC
    const r = await prisma.$queryRaw<
      { cups: bigint; points_given: bigint; free_drinks: bigint }[]
    >`
      SELECT
        COALESCE(SUM(cups)   FILTER (WHERE type = 'earn'),   0) AS cups,
        COALESCE(SUM(points) FILTER (WHERE type = 'earn'),   0) AS points_given,
        COALESCE(SUM(cups)   FILTER (WHERE type = 'redeem'), 0) AS free_drinks
      FROM point_transactions
      WHERE voided_at IS NULL
        AND created_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Phnom_Penh') AT TIME ZONE 'Asia/Phnom_Penh')`;
    const members = await prisma.users.count({ where: { role: "customer" } });
    return json({
      cups_today: Number(r[0].cups),
      points_given_today: Number(r[0].points_given),
      free_drinks_today: Number(r[0].free_drinks),
      total_members: members,
    });
  } catch (e) {
    return handle(e);
  }
}