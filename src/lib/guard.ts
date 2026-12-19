import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { AppError } from "@/lib/http";

export async function requireUser() {
  const s = await getSession();
  if (!s) throw new AppError("Not logged in", 401);
  const user = await prisma.users.findUnique({ where: { id: BigInt(s.uid) } });
  // Logged out everywhere after a password reset, or if the role changed
  if (!user || s.ver !== user.session_version || s.role !== user.role) {
    throw new AppError("Session expired. Please log in again.", 401);
  }
  return user;
}

// Reads the role from the database every time, so a removed admin loses access immediately
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") throw new AppError("Forbidden", 403);
  return user;
}
