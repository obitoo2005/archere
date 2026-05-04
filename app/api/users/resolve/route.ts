import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { validAddr } from "@/lib/usdc";

/** Resolve a username/email/wallet -> wallet address. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (!q) return NextResponse.json({ error: "q required" }, { status: 400 });

  if (validAddr(q)) {
    const u = await prisma.user.findUnique({ where: { walletAddress: q.toLowerCase() } });
    return NextResponse.json({ address: q.toLowerCase(), username: u?.username ?? null });
  }

  const u = await prisma.user.findFirst({
    where: { OR: [{ username: q }, { email: q.toLowerCase() }] },
  });
  if (!u) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ address: u.walletAddress, username: u.username });
}
