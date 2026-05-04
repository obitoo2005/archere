import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { formatUsdc } from "@/lib/usdc";

export async function GET(_req: Request, { params }: { params: { code: string } }) {
  const r = await prisma.paymentRequest.findUnique({
    where: { code: params.code },
    include: { requester: { select: { username: true, walletAddress: true } } },
  });
  if (!r) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({
    code: r.code,
    amount: formatUsdc(r.amountRaw),
    amountRaw: r.amountRaw,
    memo: r.memo,
    status: r.status,
    requester: r.requester,
    txHash: r.txHash,
  });
}
