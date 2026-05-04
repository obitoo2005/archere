import { createWalletClient, http, encodePacked, keccak256, maxUint256 } from "viem";
import { arcTestnet, publicClient, USDC_ADDRESS, PAYMENTS_ADDRESS } from "./chain";
import { ERC20_ABI, PAYMENTS_ABI, parseUsdc, validAddr } from "./usdc";
import { accountFromEncrypted } from "./wallet";
import { prisma } from "./db";

export type SendInput = {
  fromUserId: string;
  fromAddr: `0x${string}`;
  encryptedKey: string;
  toAddr: `0x${string}`;
  amount: string; // USDC string e.g. "10.50"
  memo?: string;
  ref?: `0x${string}`;
  toUserId?: string | null;
};

/**
 * Send USDC. Strategy:
 *  - If PAYMENTS_ADDRESS is configured, route via Payments contract (memos+events).
 *    Lazy-approves USDC allowance to Payments (max) on first use.
 *  - Else, fall back to a direct USDC ERC-20 transfer.
 *
 * Performs:
 *  - Address validation
 *  - Balance check
 *  - DB insert of pending Tx
 *  - Async confirmation watcher updates status to confirmed/failed
 */
export async function sendUSDC(input: SendInput) {
  if (!validAddr(input.toAddr)) throw new Error("invalid recipient");
  if (input.toAddr.toLowerCase() === input.fromAddr.toLowerCase()) throw new Error("cannot send to self");

  const amountRaw = parseUsdc(input.amount);
  if (amountRaw <= 0n) throw new Error("amount must be > 0");

  // Pre-flight: ensure balance covers amount.
  const bal = (await publicClient.readContract({
    address: USDC_ADDRESS,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [input.fromAddr],
  })) as bigint;
  if (bal < amountRaw) throw new Error(`insufficient USDC (have ${bal}, need ${amountRaw})`);

  const account = accountFromEncrypted(input.encryptedKey);
  const wallet = createWalletClient({ account, chain: arcTestnet, transport: http(process.env.ARC_RPC_URL) });

  const ref =
    input.ref ??
    (keccak256(
      encodePacked(["address", "address", "uint256", "uint256"], [input.fromAddr, input.toAddr, amountRaw, BigInt(Date.now())])
    ) as `0x${string}`);
  const memo = (input.memo ?? "").slice(0, 140);

  let hash: `0x${string}`;

  if (PAYMENTS_ADDRESS) {
    // Lazy approve Payments to pull USDC.
    const allowance = (await publicClient.readContract({
      address: USDC_ADDRESS,
      abi: ERC20_ABI,
      functionName: "allowance",
      args: [input.fromAddr, PAYMENTS_ADDRESS as `0x${string}`],
    })) as bigint;
    if (allowance < amountRaw) {
      const approveHash = await wallet.writeContract({
        address: USDC_ADDRESS,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [PAYMENTS_ADDRESS as `0x${string}`, maxUint256],
      });
      await publicClient.waitForTransactionReceipt({ hash: approveHash });
    }

    hash = await wallet.writeContract({
      address: PAYMENTS_ADDRESS as `0x${string}`,
      abi: PAYMENTS_ABI,
      functionName: "pay",
      args: [input.toAddr, amountRaw, ref, memo],
    });
  } else {
    // Direct USDC transfer fallback.
    hash = await wallet.writeContract({
      address: USDC_ADDRESS,
      abi: ERC20_ABI,
      functionName: "transfer",
      args: [input.toAddr, amountRaw],
    });
  }

  const recipient = await prisma.user.findUnique({ where: { walletAddress: input.toAddr.toLowerCase() } });

  const tx = await prisma.tx.create({
    data: {
      hash,
      fromUserId: input.fromUserId,
      toUserId: input.toUserId ?? recipient?.id ?? null,
      fromAddr: input.fromAddr.toLowerCase(),
      toAddr: input.toAddr.toLowerCase(),
      amountRaw: amountRaw.toString(),
      memo: memo || null,
      ref,
      status: "pending",
    },
  });

  // Fire-and-forget confirmation watcher (non-blocking).
  void watchTx(hash, tx.id);

  return { hash, txId: tx.id, ref };
}

async function watchTx(hash: `0x${string}`, txId: string) {
  try {
    const r = await publicClient.waitForTransactionReceipt({ hash, timeout: 120_000 });
    await prisma.tx.update({
      where: { id: txId },
      data: {
        status: r.status === "success" ? "confirmed" : "failed",
        blockNumber: Number(r.blockNumber),
      },
    });
  } catch (e) {
    await prisma.tx.update({ where: { id: txId }, data: { status: "failed" } }).catch(() => {});
  }
}
