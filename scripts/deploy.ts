/**
 * Compiles contracts/*.sol with solc and deploys to Arc Testnet via viem.
 * Usage: set DEPLOYER_PRIVATE_KEY in .env, then `npm run deploy:contracts`.
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import solc from "solc";
import { createWalletClient, createPublicClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { arcTestnet } from "../lib/chain";

function compile(name: string) {
  const source = fs.readFileSync(path.join("contracts", `${name}.sol`), "utf8");
  const input = {
    language: "Solidity",
    sources: { [`${name}.sol`]: { content: source } },
    settings: {
      optimizer: { enabled: true, runs: 1000 },
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
    },
  };
  const out = JSON.parse(solc.compile(JSON.stringify(input)));
  if (out.errors?.some((e: any) => e.severity === "error")) {
    console.error(out.errors);
    throw new Error("solc errors");
  }
  const c = out.contracts[`${name}.sol`][name];
  return { abi: c.abi, bytecode: ("0x" + c.evm.bytecode.object) as `0x${string}` };
}

async function main() {
  const rawPk = (process.env.DEPLOYER_PRIVATE_KEY ?? "").trim().replace(/^['"]|['"]$/g, "");
  if (!rawPk) throw new Error("DEPLOYER_PRIVATE_KEY missing in .env");
  const pk = (rawPk.startsWith("0x") ? rawPk : `0x${rawPk}`) as `0x${string}`;
  if (!/^0x[0-9a-fA-F]{64}$/.test(pk)) {
    throw new Error(
      `DEPLOYER_PRIVATE_KEY must be a 32-byte hex string (64 hex chars, with or without 0x). Got length ${pk.length - 2}.`
    );
  }
  const usdc = (process.env.ARC_USDC_ADDRESS ?? "0x3600000000000000000000000000000000000000") as `0x${string}`;

  const account = privateKeyToAccount(pk);
  const wallet = createWalletClient({ account, chain: arcTestnet, transport: http() });
  const pub = createPublicClient({ chain: arcTestnet, transport: http() });

  console.log("Deployer:", account.address);

  for (const name of ["Payments", "Escrow"]) {
    const { abi, bytecode } = compile(name);
    const hash = await wallet.deployContract({ abi, bytecode, args: [usdc] });
    console.log(`${name} tx:`, hash);
    const r = await pub.waitForTransactionReceipt({ hash });
    console.log(`${name} address:`, r.contractAddress);
    fs.mkdirSync("contracts/build", { recursive: true });
    fs.writeFileSync(`contracts/build/${name}.json`, JSON.stringify({ abi, address: r.contractAddress }, null, 2));
  }
  console.log("\nDone. Copy the printed addresses into your .env (NEXT_PUBLIC_PAYMENTS_ADDRESS, NEXT_PUBLIC_ESCROW_ADDRESS).");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
