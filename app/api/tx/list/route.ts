import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { publicClient } from "@/lib/chain";

export const dynamic = "force-dynamic";

/** List the current user's payments. Lazily refreshes any pending tx statuses. */
export async function GET() {
  let user;
  try { user = await requireUser(); } catch (r) { return r as Response; }

  const txs = await prisma.tx.findMany({
    where: { OR: [{ fromUserId: user.id }, { toUserId: user.id }, { fromAddr: user.walletAddress }, { toAddr: user.walletAddress }] },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  // Refresh pending
  const pendings = txs.filter((t) => t.status === "pending");
  await Promise.all(
    pendings.map(async (t) => {
      try {
        const r = await publicClient.getTransactionReceipt({ hash: t.hash as `0x${string}` });
        await prisma.tx.update({
          where: { id: t.id },
          data: {
            status: r.status === "success" ? "confirmed" : "failed",
            blockNumber: Number(r.blockNumber),
          },
        });
        t.status = r.status === "success" ? "confirmed" : "failed";
      } catch { /* still pending */ }
    })
  );

  return NextResponse.json({
    txs: txs.map((t) => ({
      id: t.id,
      hash: t.hash,
      from: t.fromAddr,
      to: t.toAddr,
      amountRaw: t.amountRaw,
      memo: t.memo,
      status: t.status,
      direction: t.fromAddr === user.walletAddress ? "out" : "in",
      createdAt: t.createdAt,
    })),
  });
}
