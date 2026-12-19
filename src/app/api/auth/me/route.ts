import { requireUser } from "@/lib/guard";
import { handle, json } from "@/lib/http";

export async function GET() {
  try {
    const u = await requireUser();
    return json({
      id: u.id,
      member_code: u.member_code,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
    });
  } catch (e) {
    return handle(e);
  }
}