import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createOtp } from "@/lib/otp";
import { sendOtpEmail } from "@/lib/email";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/ratelimit";

const Schema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(1),
});

/** Step 1 of login: verify password, send OTP to user's email, return ticket. */
export async function POST(req: Request) {
  // 10 login attempts per IP / 15 min (defends brute-force on password)
  const ipLimit = rateLimit(`login:ip:${clientIp(req)}`, 10, 15 * 60 * 1000);
  if (!ipLimit.ok) return tooManyRequests(ipLimit);

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "bad input" }, { status: 400 });
  const { identifier, password } = parsed.data;

  // 8 attempts per identifier / 15 min (locks the account, not just IP)
  const idLimit = rateLimit(`login:id:${identifier.toLowerCase()}`, 8, 15 * 60 * 1000);
  if (!idLimit.ok) return tooManyRequests(idLimit);

  const user = await prisma.user.findFirst({
    where: { OR: [{ email: identifier.toLowerCase() }, { username: identifier }] },
  });
  // Always do a hash to keep timing constant even if user not found
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : await bcrypt.compare(password, "$2a$12$invalidsaltinvalidsaltinvali.x");
  if (!user || !ok) return NextResponse.json({ error: "invalid credentials" }, { status: 401 });

  const { ticket, code } = await createOtp({
    email: user.email,
    purpose: "login",
    context: { userId: user.id },
  });

  try {
    await sendOtpEmail({ to: user.email, code, purpose: "login" });
  } catch (e: any) {
    return NextResponse.json({ error: `email send failed: ${e.message}` }, { status: 500 });
  }

  // Mask email in response: u***@example.com
  const [local, domain] = user.email.split("@");
  const maskedEmail = `${local.slice(0, 1)}${"*".repeat(Math.max(1, local.length - 1))}@${domain}`;
  return NextResponse.json({ ticket, email: maskedEmail });
}
