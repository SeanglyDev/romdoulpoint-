import { z } from "zod";
import { requireAdmin } from "@/lib/guard";
import { voidTransaction } from "@/lib/points";
import { handle, json, parseId, readJson } from "@/lib/http";

const Body = z.object({ reason: z.string().trim().max(255).optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const id = parseId((await params).id);
    const body = Body.safeParse((await readJson(req)) ?? {});
    return json(await voidTransaction(id, admin.id, body.success ? body.data.reason : undefined));
  } catch (e) {
    return handle(e);
  }
}