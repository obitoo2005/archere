import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createOtp } from "@/lib/otp";
import { sendOtpEmail } from "@/lib/email";
import { rateLimit, clientIp, rateLimitHeaders, tooManyRequests } from "@/lib/ratelimit";

const Schema = z.object({
  email: z.string().email().toLowerCase(),
  username: z.string().min(3).max(24).regex(/^[a-z0-9_]+$/i),
  password: z.string().min(8).max(128),
});

/** Step 1 of signup: validate, hash password, send OTP, return ticket. */
export async function POST(req: Request) {
  // 5 signup attempts per IP per hour
  const ipLimit = rateLimit(`signup:ip:${clientIp(req)}`, 5, 60 * 60 * 1000);
  if (!ipLimit.ok) return tooManyRequests(ipLimit);

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { email, username, password } = parsed.data;

  // 3 signup attempts per email per day
  const emailLimit = rateLimit(`signup:email:${email}`, 3, 24 * 60 * 60 * 1000);
  if (!emailLimit.ok) return tooManyRequests(emailLimit);

  const existing = await prisma.user.findFirst({ where: { OR: [{ email }, { username }] } });
  if (existing) return NextResponse.json({ error: "email or username already in use" }, { status: 409 });

  const passwordHash = await bcrypt.hash(password, 12);
  const { ticket, code } = await createOtp({
    email,
    purpose: "signup",
    context: { email, username, passwordHash },
  });

  try {
    await sendOtpEmail({ to: email, code, purpose: "signup" });
  } catch (e: any) {
    return NextResponse.json({ error: `email send failed: ${e.message}` }, { status: 500 });
  }

  return NextResponse.json({ ticket, email });
}
