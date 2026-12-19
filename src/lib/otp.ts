import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendOtpEmail } from "@/lib/mail";
import { AppError } from "@/lib/http";

export type OtpPurpose = "register" | "reset";

export function generateCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashCode(email: string, code: string, purpose: OtpPurpose) {
  return createHmac("sha256", process.env.SESSION_SECRET!)
    .update(`${purpose}:${email}:${code}`)
    .digest("hex");
}

export async function issueOtp(
  email: string,
  purpose: OtpPurpose,
  payload?: Record<string, string | null>
) {
  const last = await prisma.email_otps.findFirst({
    where: { email, purpose },
    orderBy: { created_at: "desc" },
  });
  if (last && Date.now() - last.created_at.getTime() < 60_000) {
    throw new AppError("Please wait a minute before requesting a new code", 429);
  }
  const code = generateCode();
  await prisma.email_otps.create({
    data: {
      email,
      purpose,
      payload,
      code_hash: hashCode(email, code, purpose),
      expires_at: new Date(Date.now() + 5 * 60_000),
    },
  });
  if (process.env.NODE_ENV !== "production") {
    console.log(`[DEV] ${purpose} OTP for ${email}: ${code}`);
  }
  await sendOtpEmail(email, code);
}

export async function consumeOtp(email: string, code: string, purpose: OtpPurpose) {
  const otp = await prisma.email_otps.findFirst({
    where: { email, purpose, used_at: null, expires_at: { gt: new Date() } },
    orderBy: { created_at: "desc" },
  });
  if (!otp || otp.attempts >= 5) {
    throw new AppError("Code expired or too many attempts. Request a new code.", 400);
  }
  const a = Buffer.from(otp.code_hash);
  const b = Buffer.from(hashCode(email, code, purpose));
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await prisma.email_otps.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError("Wrong code", 400);
  }
  const claimed = await prisma.email_otps.updateMany({
    where: { id: otp.id, used_at: null },
    data: { used_at: new Date() },
  });
  if (claimed.count === 0) throw new AppError("Code already used", 400);
  return otp;
}