import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createOtp } from "@/lib/otp";
import { sendOtpEmail } from "@/lib/email";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/ratelimit";

const Schema = z.object({ ticket: z.string().min(10) });

/** Resend the OTP code attached to an existing ticket (creates a fresh ticket id). */
export async function POST(req: Request) {
  // 3 resends per IP / 15 min
  const ipLimit = rateLimit(`otp-resend:ip:${clientIp(req)}`, 3, 15 * 60 * 1000);
  if (!ipLimit.ok) return tooManyRequests(ipLimit);

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const prev = await prisma.emailOtp.findUnique({ where: { id: parsed.data.ticket } });
  if (!prev || prev.consumedAt) return NextResponse.json({ error: "Invalid ticket" }, { status: 400 });

  // Also rate limit by email so attacker can't rotate IPs to spam someone's inbox
  const emailLimit = rateLimit(`otp-resend:email:${prev.email}`, 5, 60 * 60 * 1000);
  if (!emailLimit.ok) return tooManyRequests(emailLimit);

  const ctx = JSON.parse(prev.context);
  const { ticket, code } = await createOtp({
    email: prev.email,
    purpose: prev.purpose as "signup" | "login",
    context: ctx,
  });

  try {
    await sendOtpEmail({ to: prev.email, code, purpose: prev.purpose as "signup" | "login" });
  } catch (e: any) {
    return NextResponse.json({ error: `email send failed: ${e.message}` }, { status: 500 });
  }

  return NextResponse.json({ ticket });
}
