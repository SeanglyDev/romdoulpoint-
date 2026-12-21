import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type Role = "admin" | "customer";
export type Session = { uid: string; role: Role; ver: number };

// How many days a login lasts. Admin is 3 days. Change the customer number if you want.
const SESSION_DAYS: Record<Role, number> = { admin: 3, customer: 30 };

const secret = () => new TextEncoder().encode(process.env.SESSION_SECRET);

export async function createSession(uid: bigint, role: Role, ver: number, persist = true) {
  const days = SESSION_DAYS[role];
  const token = await new SignJWT({ role, ver })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(uid.toString())
    .setExpirationTime(`${days}d`)
    .sign(secret());
  (await cookies()).set("session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(persist ? { maxAge: 60 * 60 * 24 * days } : {}), // no maxAge = ends when the browser closes
  });
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get("session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return {
      uid: payload.sub!,
      role: payload.role as Role,
      ver: Number(payload.ver ?? 0),
    };
  } catch {
    return null;
  }
}

export async function destroySession() {
  (await cookies()).delete("session");
}