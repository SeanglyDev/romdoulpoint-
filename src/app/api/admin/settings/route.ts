import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guard";
import { getSettings } from "@/lib/points";
import { AppError, handle, json, readJson } from "@/lib/http";

const num = z.number().int().min(1).max(1000);
const Body = z.object({ points_per_cup: num.optional(), points_per_free_drink: num.optional() });

export async function GET() {
  try {
    await requireAdmin();
    const s = await getSettings(prisma);
    return json({ points_per_cup: s.perCup, points_per_free_drink: s.perDrink });
  } catch (e) {
    return handle(e);
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdmin();
    const body = Body.safeParse(await readJson(req));
    if (!body.success) throw new AppError("Values must be whole numbers from 1 to 1000", 400);
    for (const [key, v] of Object.entries(body.data)) {
      if (v === undefined) continue;
      await prisma.settings.upsert({
        where: { key },
        update: { value: String(v), updated_at: new Date() },
        create: { key, value: String(v) },
      });
    }
    const s = await getSettings(prisma);
    return json({ points_per_cup: s.perCup, points_per_free_drink: s.perDrink });
  } catch (e) {
    return handle(e);
  }
}