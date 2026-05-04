import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { publicClient, USDC_ADDRESS } from "@/lib/chain";
import { ERC20_ABI, formatUsdc } from "@/lib/usdc";

export const dynamic = "force-dynamic";

export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ user: null });
  const balRaw = (await publicClient.readContract({
    address: USDC_ADDRESS,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [u.walletAddress as `0x${string}`],
  })) as bigint;
  return NextResponse.json({
    user: {
      id: u.id,
      email: u.email,
      username: u.username,
      walletAddress: u.walletAddress,
    },
    balance: formatUsdc(balRaw),
    balanceRaw: balRaw.toString(),
  });
}
