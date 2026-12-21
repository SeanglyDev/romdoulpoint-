import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { AppError } from "@/lib/http";

// Only the columns we need. cache() shares one query between the layout and the page.
export const requireUser = cache(async () => {
  const s = await getSession();
  if (!s) throw new AppError("Not logged in", 401);
  const user = await prisma.users.findUnique({
    where: { id: BigInt(s.uid) },
    select: {
      id: true, member_code: true, name: true, email: true,
      phone: true, role: true, session_version: true,
    },
  });
  if (!user || s.ver !== user.session_version || s.role !== user.role) {
    throw new AppError("Session expired. Please log in again.", 401);
  }
  return user;
});

// Reads the role from the database, so a removed admin loses access immediately
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") throw new AppError("Forbidden", 403);
  return user;
}

// For admin pages: sends the visitor to the right place
export const adminPage = cache(async () => {
  let user: Awaited<ReturnType<typeof requireUser>>;
  try {
    user = await requireUser();
  } catch {
    redirect("/admin/login");
  }
  if (user.role !== "admin") redirect("/card");
  return user;
});