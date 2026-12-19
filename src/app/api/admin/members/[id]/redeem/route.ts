import { z } from "zod";
import { requireAdmin } from "@/lib/guard";
import { redeemDrinks } from "@/lib/points";
import { AppError, handle, json, parseId, readJson } from "@/lib/http";

const Body = z.object({ drinks: z.number().int().min(1).max(100) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const id = parseId((await params).id);
    const body = Body.safeParse(await readJson(req));
    if (!body.success) throw new AppError("drinks must be a whole number from 1 to 100", 400);
    return json(await redeemDrinks(id, admin.id, body.data.drinks), { status: 201 });
  } catch (e) {
    return handle(e);
  }
}