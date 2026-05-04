import { isAddress } from "viem";

// USDC on Arc has an ERC-20 interface with 6 decimals.
export const USDC_DECIMALS = 6;

export const ERC20_ABI = [
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "a", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "allowance", stateMutability: "view", inputs: [{ name: "o", type: "address" }, { name: "s", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "approve", stateMutability: "nonpayable", inputs: [{ name: "s", type: "address" }, { name: "a", type: "uint256" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "transfer", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "a", type: "uint256" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "decimals", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
  { type: "event", name: "Transfer", inputs: [{ indexed: true, name: "from", type: "address" }, { indexed: true, name: "to", type: "address" }, { indexed: false, name: "value", type: "uint256" }] },
] as const;

export const PAYMENTS_ABI = [
  { type: "function", name: "pay", stateMutability: "nonpayable", inputs: [
    { name: "to", type: "address" }, { name: "amount", type: "uint256" }, { name: "ref", type: "bytes32" }, { name: "memo", type: "string" }
  ], outputs: [] },
  { type: "function", name: "paySplit", stateMutability: "nonpayable", inputs: [
    { name: "recipients", type: "address[]" }, { name: "amounts", type: "uint256[]" }, { name: "ref", type: "bytes32" }, { name: "memo", type: "string" }
  ], outputs: [] },
  { type: "event", name: "PaymentSent", inputs: [
    { indexed: true, name: "from", type: "address" },
    { indexed: true, name: "to", type: "address" },
    { indexed: false, name: "amount", type: "uint256" },
    { indexed: false, name: "nonce", type: "uint256" },
    { indexed: true, name: "ref", type: "bytes32" },
    { indexed: false, name: "memo", type: "string" },
    { indexed: false, name: "timestamp", type: "uint256" },
  ] },
] as const;

export function parseUsdc(amount: string): bigint {
  const cleaned = amount.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(cleaned)) throw new Error("invalid amount");
  const [whole, frac = ""] = cleaned.split(".");
  return BigInt(whole) * 10n ** BigInt(USDC_DECIMALS) + BigInt(frac.padEnd(USDC_DECIMALS, "0"));
}

export function formatUsdc(raw: bigint | string): string {
  const r = typeof raw === "string" ? BigInt(raw) : raw;
  const base = 10n ** BigInt(USDC_DECIMALS);
  const whole = r / base;
  const frac = (r % base).toString().padStart(USDC_DECIMALS, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

export function validAddr(s: string): s is `0x${string}` {
  return isAddress(s);
}
