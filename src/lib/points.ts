import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/http";

type Db = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

export async function getSettings(db: Db) {
  const rows = await db.settings.findMany({
    where: { key: { in: ["points_per_cup", "points_per_free_drink"] } },
  });
  const m = Object.fromEntries(rows.map((r) => [r.key, Number(r.value)]));
  return { perCup: m.points_per_cup ?? 1, perDrink: m.points_per_free_drink ?? 10 };
}

export async function getBalance(db: Db, userId: bigint) {
  const r = await db.point_transactions.aggregate({
    _sum: { points: true },
    where: { user_id: userId, voided_at: null },
  });
  return r._sum.points ?? 0;
}

export async function addPoints(memberId: bigint, adminId: bigint, cups: number) {
  const member = await prisma.users.findFirst({ where: { id: memberId, role: "customer" } });
  if (!member) throw new AppError("Member not found", 404);
  const { perCup } = await getSettings(prisma);
  const txn = await prisma.point_transactions.create({
    data: { user_id: memberId, admin_id: adminId, type: "earn", cups, points: cups * perCup },
  });
  return { txn, balance: await getBalance(prisma, memberId) };
}

export async function redeemDrinks(memberId: bigint, adminId: bigint, drinks: number) {
  return prisma.$transaction(async (tx) => {
    // Lock the member row so two admins cannot spend the same points at once
    const locked = await tx.$queryRaw<{ id: bigint }[]>`
      SELECT id FROM users WHERE id = ${memberId} AND role = 'customer' FOR UPDATE`;
    if (locked.length === 0) throw new AppError("Member not found", 404);

    const { perDrink } = await getSettings(tx);
    const balance = await getBalance(tx, memberId);
    const cost = drinks * perDrink;
    if (balance < cost) {
      throw new AppError(`Not enough points. Balance ${balance}, needed ${cost}`, 400);
    }
    const txn = await tx.point_transactions.create({
      data: { user_id: memberId, admin_id: adminId, type: "redeem", cups: drinks, points: -cost },
    });
    return { txn, balance: balance - cost };
  });
}

export async function voidTransaction(txnId: bigint, adminId: bigint, reason?: string) {
  return prisma.$transaction(async (tx) => {
    const t = await tx.point_transactions.findUnique({ where: { id: txnId } });
    if (!t) throw new AppError("Transaction not found", 404);
    if (t.voided_at) throw new AppError("Already voided", 400);

    await tx.$queryRaw`SELECT id FROM users WHERE id = ${t.user_id} FOR UPDATE`;

    // Voiding an earn entry removes points, so the balance must stay at 0 or more
    if (t.type === "earn") {
      const balance = await getBalance(tx, t.user_id);
      if (balance - t.points < 0) {
        throw new AppError("Cannot void: the member already spent these points", 409);
      }
    }
    const r = await tx.point_transactions.updateMany({
      where: { id: txnId, voided_at: null },
      data: { voided_at: new Date(), voided_by: adminId, void_reason: reason ?? null },
    });
    if (r.count === 0) throw new AppError("Already voided", 400);
    return { balance: await getBalance(tx, t.user_id) };
  });
}