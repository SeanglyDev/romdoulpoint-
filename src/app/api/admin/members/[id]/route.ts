import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guard";
import { getBalance, getSettings } from "@/lib/points";
import { AppError, handle, json, parseId } from "@/lib/http";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const id = parseId((await params).id);
    const member = await prisma.users.findFirst({
      where: { id, role: "customer" },
      select: { id: true, member_code: true, name: true, email: true, phone: true, created_at: true },
    });
    if (!member) throw new AppError("Member not found", 404);

    const { perDrink } = await getSettings(prisma);
    const balance = await getBalance(prisma, id);
    const history = await prisma.point_transactions.findMany({
      where: { user_id: id },
      orderBy: { created_at: "desc" },
      take: 50,
      select: { id: true, type: true, cups: true, points: true, created_at: true, voided_at: true, void_reason: true },
    });
    return json({
      member,
      balance,
      points_per_free_drink: perDrink,
      free_drinks_ready: Math.floor(balance / perDrink),
      history,
    });
  } catch (e) {
    return handle(e);
  }
}