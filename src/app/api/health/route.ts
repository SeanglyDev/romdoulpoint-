import { prisma } from "@/lib/prisma";

export async function GET() {
  const users = await prisma.users.count();
  return Response.json({ ok: true, users });
}