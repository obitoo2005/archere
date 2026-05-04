import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendUSDC } from "@/lib/payments";
import { validAddr } from "@/lib/usdc";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/ratelimit";

const Schema = z.object({
  to: z.string().min(1), // wallet | username | email
  amount: z.string().regex(/^\d+(\.\d{1,6})?$/),
  memo: z.string().max(140).optional(),
  requestCode: z.string().optional(),
});

export async function POST(req: Request) {
  // Per-IP burst protection
  const ipLimit = rateLimit(`tx-send:ip:${clientIp(req)}`, 60, 60 * 1000);
  if (!ipLimit.ok) return tooManyRequests(ipLimit);

  let user;
  try { user = await requireUser(); } catch (r) { return r as Response; }

  // 20 sends per user per minute (sane upper bound; tune for your product)
  const userLimit = rateLimit(`tx-send:user:${user.id}`, 20, 60 * 1000);
  if (!userLimit.ok) return tooManyRequests(userLimit);

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "bad input" }, { status: 400 });

  // Defensive: reject self-sends at the API layer (contract also rejects, but fail fast)
  if (validAddr(parsed.data.to) && parsed.data.to.toLowerCase() === user.walletAddress.toLowerCase()) {
    return NextResponse.json({ error: "cannot send to yourself" }, { status: 400 });
  }

  // Resolve recipient
  let toAddr: `0x${string}`;
  let toUserId: string | null = null;

  if (validAddr(parsed.data.to)) {
    toAddr = parsed.data.to.toLowerCase() as `0x${string}`;
    const u = await prisma.user.findUnique({ where: { walletAddress: toAddr } });
    toUserId = u?.id ?? null;
  } else {
    const u = await prisma.user.findFirst({
      where: { OR: [{ username: parsed.data.to }, { email: parsed.data.to.toLowerCase() }] },
    });
    if (!u) return NextResponse.json({ error: "recipient not found" }, { status: 404 });
    toAddr = u.walletAddress as `0x${string}`;
    toUserId = u.id;
  }

  try {
    const result = await sendUSDC({
      fromUserId: user.id,
      fromAddr: user.walletAddress as `0x${string}`,
      encryptedKey: user.encryptedKey,
      toAddr,
      amount: parsed.data.amount,
      memo: parsed.data.memo,
      toUserId,
    });

    if (parsed.data.requestCode) {
      await prisma.paymentRequest.updateMany({
        where: { code: parsed.data.requestCode, status: "open" },
        data: { status: "paid", payerId: user.id, txHash: result.hash },
      });
    }

    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "send failed" }, { status: 400 });
  }
}
