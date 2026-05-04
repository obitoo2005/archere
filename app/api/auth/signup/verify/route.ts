import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { verifyOtp } from "@/lib/otp";
import { createSession } from "@/lib/auth";
import { createWallet, encryptKey } from "@/lib/wallet";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/ratelimit";

const Schema = z.object({
  ticket: z.string().min(10),
  code: z.string().regex(/^\d{6}$/),
});

/** Step 2 of signup: verify OTP, create user + wallet, set session. */
export async function POST(req: Request) {
  const ipLimit = rateLimit(`otp-verify:ip:${clientIp(req)}`, 20, 15 * 60 * 1000);
  if (!ipLimit.ok) return tooManyRequests(ipLimit);

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  let ctx;
  try {
    ctx = await verifyOtp({ ticket: parsed.data.ticket, code: parsed.data.code, purpose: "signup" });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }

  // Re-check uniqueness (race condition guard)
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: ctx.email }, { username: ctx.username }] },
  });
  if (existing) return NextResponse.json({ error: "email or username already in use" }, { status: 409 });

  const { privateKey, address } = createWallet();
  const user = await prisma.user.create({
    data: {
      email: ctx.email,
      username: ctx.username,
      passwordHash: ctx.passwordHash,
      walletAddress: address.toLowerCase(),
      encryptedKey: encryptKey(privateKey),
    },
  });

  await createSession(user.id);
  return NextResponse.json({ id: user.id, username: user.username, walletAddress: user.walletAddress });
}
