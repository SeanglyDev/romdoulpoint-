import { prisma } from "@/lib/prisma";
import { adminPage } from "@/lib/guard";
import { getSettings } from "@/lib/points";
import { DAILY_CUPS_GOAL } from "./config";

type DayRow = { cups_today: number; points_today: number; drinks_today: number; points_yesterday: number };
type RetRow = { members_today: number; returning_today: number };
type CountRow = { n: number };
type BucketRow = { total: number; ready: number; close_to: number };
type TopRow = { id: bigint; name: string; member_code: string; points_balance: number };
type WeekRow = { dow: number; cups: number; redeemed: number };
type WeeksRow = { n: number; issued: number; redeemed: number };

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export async function getDashboard() {
  await adminPage();
  const { perDrink } = await getSettings(prisma);
  const half = Math.ceil(perDrink / 2);

  // Every query runs at the same time. "Today" starts at midnight in Cambodia.
  const [[day], [ret], [month], [buckets], top, weekRows, weeksRows] = await Promise.all([
    prisma.$queryRaw<DayRow[]>`
      WITH b AS (SELECT (date_trunc('day', now() AT TIME ZONE 'Asia/Phnom_Penh') AT TIME ZONE 'Asia/Phnom_Penh') AS today)
      SELECT
        COALESCE(SUM(t.cups)   FILTER (WHERE t.type = 'earn'   AND t.created_at >= b.today), 0)::int AS cups_today,
        COALESCE(SUM(t.points) FILTER (WHERE t.type = 'earn'   AND t.created_at >= b.today), 0)::int AS points_today,
        COALESCE(SUM(t.cups)   FILTER (WHERE t.type = 'redeem' AND t.created_at >= b.today), 0)::int AS drinks_today,
        COALESCE(SUM(t.points) FILTER (WHERE t.type = 'earn'   AND t.created_at <  b.today), 0)::int AS points_yesterday
      FROM b
      LEFT JOIN point_transactions t
        ON t.voided_at IS NULL AND t.created_at >= b.today - interval '1 day'`,

    prisma.$queryRaw<RetRow[]>`
      WITH b AS (SELECT (date_trunc('day', now() AT TIME ZONE 'Asia/Phnom_Penh') AT TIME ZONE 'Asia/Phnom_Penh') AS today)
      SELECT COUNT(*)::int AS members_today,
             COUNT(*) FILTER (WHERE is_returning)::int AS returning_today
      FROM (
        SELECT t.user_id,
               EXISTS (SELECT 1 FROM point_transactions p
                       WHERE p.user_id = t.user_id AND p.voided_at IS NULL AND p.created_at < b.today) AS is_returning
        FROM b
        JOIN point_transactions t ON t.voided_at IS NULL AND t.created_at >= b.today
        GROUP BY t.user_id, b.today
      ) x`,

    prisma.$queryRaw<CountRow[]>`
      SELECT COUNT(*)::int AS n FROM users
      WHERE role = 'customer'
        AND created_at >= (date_trunc('month', now() AT TIME ZONE 'Asia/Phnom_Penh') AT TIME ZONE 'Asia/Phnom_Penh')`,

    prisma.$queryRaw<BucketRow[]>`
      SELECT COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE points_balance >= ${perDrink})::int AS ready,
             COUNT(*) FILTER (WHERE points_balance >= ${half} AND points_balance < ${perDrink})::int AS close_to
      FROM users WHERE role = 'customer'`,

    prisma.$queryRaw<TopRow[]>`
      SELECT id, name, member_code, points_balance FROM users
      WHERE role = 'customer' AND points_balance > 0
      ORDER BY points_balance DESC, id LIMIT 5`,

    prisma.$queryRaw<WeekRow[]>`
      WITH w AS (SELECT (date_trunc('week', now() AT TIME ZONE 'Asia/Phnom_Penh') AT TIME ZONE 'Asia/Phnom_Penh') AS start)
      SELECT EXTRACT(isodow FROM t.created_at AT TIME ZONE 'Asia/Phnom_Penh')::int AS dow,
             COALESCE(SUM(t.cups) FILTER (WHERE t.type = 'earn'), 0)::int AS cups,
             COALESCE(-SUM(t.points) FILTER (WHERE t.type = 'redeem'), 0)::int AS redeemed
      FROM w
      JOIN point_transactions t
        ON t.voided_at IS NULL AND t.created_at >= w.start AND t.created_at < w.start + interval '7 days'
      GROUP BY 1`,

    prisma.$queryRaw<WeeksRow[]>`
      WITH w AS (SELECT date_trunc('week', now() AT TIME ZONE 'Asia/Phnom_Penh') AS cur),
      agg AS (
        SELECT date_trunc('week', t.created_at AT TIME ZONE 'Asia/Phnom_Penh') AS wk,
               COALESCE(SUM(t.points) FILTER (WHERE t.type = 'earn'), 0) AS issued,
               COALESCE(-SUM(t.points) FILTER (WHERE t.type = 'redeem'), 0) AS redeemed
        FROM w
        JOIN point_transactions t
          ON t.voided_at IS NULL
         AND t.created_at >= ((w.cur - interval '49 days') AT TIME ZONE 'Asia/Phnom_Penh')
        GROUP BY 1
      )
      SELECT g.n::int AS n, COALESCE(a.issued, 0)::int AS issued, COALESCE(a.redeemed, 0)::int AS redeemed
      FROM w
      CROSS JOIN generate_series(0, 7) AS g(n)
      LEFT JOIN agg a ON a.wk = w.cur - ((7 - g.n) * interval '7 days')
      ORDER BY g.n`,
  ]);

  const total = buckets?.total ?? 0;
  const ready = buckets?.ready ?? 0;
  const close = buckets?.close_to ?? 0;

  return {
    goal: DAILY_CUPS_GOAL,
    members: { total, newThisMonth: month?.n ?? 0 },
    cupsToday: day.cups_today,
    pointsToday: day.points_today,
    drinksToday: day.drinks_today,
    pointsDeltaPct:
      day.points_yesterday > 0
        ? Math.round(((day.points_today - day.points_yesterday) / day.points_yesterday) * 100)
        : null,
    rings: {
      goal: Math.min(100, pct(day.cups_today, DAILY_CUPS_GOAL)),
      returning: pct(ret?.returning_today ?? 0, ret?.members_today ?? 0),
      redeemed: pct(day.drinks_today, day.cups_today),
    },
    progress: { total, ready, close, started: Math.max(0, total - ready - close) },
    top,
    week: DAYS.map((label, i) => {
      const r = weekRows.find((w) => w.dow === i + 1);
      return { label, a: r?.cups ?? 0, b: r?.redeemed ?? 0 };
    }),
    weeks: weeksRows.map((w) => ({ label: `W${w.n + 1}`, a: w.issued, b: w.redeemed })),
  };
}