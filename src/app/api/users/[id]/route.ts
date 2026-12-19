import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const UpdateUser = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  email: z.email().trim().toLowerCase().optional(),
  role: z.enum(["admin", "customer"]).optional(),
}).strict().refine((data) => Object.keys(data).length > 0);

type Context = { params: Promise<{ id: string }> };

async function authorize(id: string) {
  const session = await getSession();
  if (!session) return { response: Response.json({ error: "Not logged in" }, { status: 401 }) };
  if (session.role !== "admin" && session.uid !== id) {
    return { response: Response.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { session };
}

function parseId(value: string): bigint | null {
  return /^\d+$/.test(value) && BigInt(value) > 0n ? BigInt(value) : null;
}

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const userId = parseId(id);
  if (!userId) return Response.json({ error: "Invalid user ID" }, { status: 400 });
  const auth = await authorize(id);
  if (auth.response) return auth.response;

  const user = await prisma.users.findUnique({ where: { id: userId } });
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });
  return Response.json({
    id: user.id.toString(),
    member_code: user.member_code,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    created_at: user.created_at,
    updated_at: user.updated_at,
  });
}

export async function PUT(request: Request, { params }: Context) {
  const { id } = await params;
  const userId = parseId(id);
  if (!userId) return Response.json({ error: "Invalid user ID" }, { status: 400 });
  const auth = await authorize(id);
  if (auth.response) return auth.response;

  const parsed = UpdateUser.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid user data" }, { status: 400 });
  if (auth.session.role !== "admin" && (parsed.data.email !== undefined || parsed.data.role !== undefined)) {
    return Response.json({ error: "Only admins can change email or role" }, { status: 403 });
  }

  try {
    const user = await prisma.users.update({ where: { id: userId }, data: parsed.data });
    return Response.json({
      id: user.id.toString(), member_code: user.member_code, name: user.name,
      email: user.email, phone: user.phone, role: user.role,
      created_at: user.created_at, updated_at: user.updated_at,
    });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "P2025") return Response.json({ error: "User not found" }, { status: 404 });
    if (code === "P2002") return Response.json({ error: "Email or phone is already in use" }, { status: 409 });
    throw error;
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const userId = parseId(id);
  if (!userId) return Response.json({ error: "Invalid user ID" }, { status: 400 });
  const auth = await authorize(id);
  if (auth.response) return auth.response;
  if (auth.session.role !== "admin") {
    return Response.json({ error: "Only admins can delete users" }, { status: 403 });
  }

  try {
    await prisma.users.delete({ where: { id: userId } });
    return Response.json({ ok: true });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "P2025") return Response.json({ error: "User not found" }, { status: 404 });
    if (code === "P2003") {
      return Response.json({ error: "User has related transactions and cannot be deleted" }, { status: 409 });
    }
    throw error;
  }
}
