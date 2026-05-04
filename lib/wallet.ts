import crypto from "node:crypto";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";

/**
 * Custodial wallet abstraction:
 *  - Generate EVM private keys server-side
 *  - Encrypt with AES-256-GCM using WALLET_MASTER_KEY (hex 32 bytes)
 *  - Store ciphertext in DB
 *
 * This is a pragmatic default. For production-grade security, integrate with
 * a KMS (AWS KMS / Circle Wallets) and never let raw plaintext keys exist
 * outside an HSM boundary.
 */

function getMasterKey(): Buffer {
  const hex = process.env.WALLET_MASTER_KEY;
  if (!hex || hex.length !== 64) throw new Error("WALLET_MASTER_KEY must be 32-byte hex");
  return Buffer.from(hex, "hex");
}

export function createWallet() {
  const pk = generatePrivateKey();
  const account = privateKeyToAccount(pk);
  return { privateKey: pk, address: account.address };
}

export function encryptKey(privateKey: `0x${string}`): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getMasterKey(), iv);
  const enc = Buffer.concat([cipher.update(privateKey, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, enc, tag]).toString("base64");
}

export function decryptKey(blob: string): `0x${string}` {
  const buf = Buffer.from(blob, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(buf.length - 16);
  const enc = buf.subarray(12, buf.length - 16);
  const decipher = crypto.createDecipheriv("aes-256-gcm", getMasterKey(), iv);
  decipher.setAuthTag(tag);
  const dec = Buffer.concat([decipher.update(enc), decipher.final()]);
  return dec.toString("utf8") as `0x${string}`;
}

export function accountFromEncrypted(blob: string) {
  return privateKeyToAccount(decryptKey(blob));
}
