import { createHash, randomInt } from "crypto";
import { prisma } from "@/lib/db";

const TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

export function generateCode(): string {
  // 6-digit, leading-zeros allowed
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

/** Create an OTP, replacing any unconsumed prior OTPs for this email/purpose. */
export async function createOtp(args: {
  email: string;
  purpose: "signup" | "login";
  context: Record<string, unknown>;
}) {
  const code = generateCode();
  // Invalidate previous unconsumed OTPs for same email+purpose
  await prisma.emailOtp.deleteMany({
    where: { email: args.email, purpose: args.purpose, consumedAt: null },
  });
  const otp = await prisma.emailOtp.create({
    data: {
      email: args.email,
      purpose: args.purpose,
      codeHash: hashCode(code),
      context: JSON.stringify(args.context),
      expiresAt: new Date(Date.now() + TTL_MS),
    },
  });
  return { ticket: otp.id, code };
}

/** Verify code by ticket id. Throws on failure. Returns context on success. */
export async function verifyOtp(args: { ticket: string; code: string; purpose: "signup" | "login" }) {
  const otp = await prisma.emailOtp.findUnique({ where: { id: args.ticket } });
  if (!otp || otp.purpose !== args.purpose) throw new Error("Invalid ticket");
  if (otp.consumedAt) throw new Error("Code already used");
  if (otp.expiresAt < new Date()) throw new Error("Code expired");
  if (otp.attempts >= MAX_ATTEMPTS) throw new Error("Too many attempts");

  if (otp.codeHash !== hashCode(args.code)) {
    await prisma.emailOtp.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    throw new Error("Invalid code");
  }

  await prisma.emailOtp.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });
  return JSON.parse(otp.context) as Record<string, any>;
}
