import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guard";
import { getBalance, getSettings } from "@/lib/points";
import { handle, json } from "@/lib/http";

export async function GET() {
  try {
    const user = await requireUser();
    const { perDrink } = await getSettings(prisma);
    const balance = await getBalance(prisma, user.id);
    const history = await prisma.point_transactions.findMany({
      where: { user_id: user.id, voided_at: null },
      orderBy: { created_at: "desc" },
      take: 30,
      select: { id: true, type: true, cups: true, points: true, created_at: true },
    });
    return json({
      user: { member_code: user.member_code, name: user.name, email: user.email, phone: user.phone },
      balance,
      points_per_free_drink: perDrink,
      free_drinks_ready: Math.floor(balance / perDrink),
      points_to_next: perDrink - (balance % perDrink),
      history,
    });
  } catch (e) {
    return handle(e);
  }
}