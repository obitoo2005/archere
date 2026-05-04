# Archere — System Architecture

## High-level

```
                ┌─────────────────────────────┐
                │        Browser (UI)         │
                │  Next.js · Tailwind · FM    │
                └──────────────┬──────────────┘
                               │  fetch /api/*
                ┌──────────────┴──────────────┐
                │     Next.js API Routes      │
                │  (auth, tx, requests, me)   │
                └──┬─────────────┬────────────┘
                   │             │
           ┌───────▼──┐     ┌────▼────────────┐
           │  Prisma  │     │  lib/payments    │
           │ (SQLite/ │     │  ─ viem signer   │
           │  PG)     │     │  ─ AES-GCM keys  │
           └──────────┘     └────┬────────────┘
                                 │ JSON-RPC
                            ┌────▼────────────┐
                            │   Arc Testnet   │
                            │  Payments.sol   │
                            │  Escrow.sol     │
                            │  USDC ERC-20    │
                            └─────────────────┘
```

## Boundaries

- **Application logic** (auth, user mapping, request links, history) lives in
  Postgres/SQLite via Prisma. Never trusts on-chain state for app-level rules.
- **Money** lives on-chain. The DB only mirrors it for UX (history, statuses).
- **Keys** are encrypted in DB; only decrypted in-memory inside `lib/payments.ts`
  during a signing operation.

## Send flow (sequence)

```
UI ─► POST /api/tx/send {to, amount, memo}
        │
        ├─ requireUser()                       (cookie JWT)
        ├─ resolve recipient                   (DB lookup or 0x parse)
        ├─ sendUSDC():
        │     ├─ validate address + amount
        │     ├─ readContract balanceOf        (Arc RPC)
        │     ├─ accountFromEncrypted          (AES-GCM decrypt)
        │     ├─ if Payments addr set:
        │     │     readContract allowance
        │     │     if low → approve(max)
        │     │     writeContract pay(to, amt, ref, memo)
        │     ├─ else writeContract USDC.transfer
        │     ├─ INSERT Tx{ status: pending }  (DB)
        │     └─ spawn watcher:
        │           waitForTransactionReceipt
        │           UPDATE Tx{ status: confirmed|failed, blockNumber }
        └─ return { hash, txId }
UI ◄── { hash } → polls /api/tx/list
```

## Smart contracts

### Payments.sol

- `pay(to, amount, ref, memo)` — pulls USDC from caller via `transferFrom`,
  emits `PaymentSent` with indexed sender/recipient/ref + memo.
- `paySplit(recipients[], amounts[], ref, memo)` — single-call payment splitting.
- Per-sender `nonceOf` increments with every payment for app-level uniqueness.

### Escrow.sol

- `fund(payee, amount, expiry, ref)` → returns deal id. USDC pulled via `transferFrom`.
- `release(id)` — payer-only: pays out to payee.
- `refund(id)` — after expiry, either party can refund the payer.

## Cross-border / FX (future-ready hooks)

- `Payments.paySplit` is FX-ready: route `[recipient, fxRouter]` with a small
  cut to a FX adapter that calls Arc's `StableFX` (USDC ↔ EURC).
- Recipient can be a contract (e.g. agent, escrow, payroll splitter).

## Scalability

- **Tx submission** is non-blocking after broadcast — confirmation is watched
  asynchronously and reflected in the DB.
- **Reads** are batched in `/api/tx/list` (single DB query + parallel receipt
  refreshes).
- **Memos** capped at 140 bytes to bound gas.
- **Allowance** approved once per user per contract (`maxUint256`), so subsequent
  sends are 1 tx each.
- **Indexes** on `Tx.fromAddr` / `toAddr` / `status` for cheap filtering.
- **Queueing**: under load, `sendUSDC` can be wrapped in a worker queue (BullMQ)
  with one worker per signer to avoid nonce races.

## Security

| Threat                     | Mitigation                                                  |
|----------------------------|-------------------------------------------------------------|
| Key leak (DB compromise)   | AES-256-GCM with master key; per-record IV                  |
| Replay / double-spend      | USDC ERC-20 + EVM nonce; app-level `nonceOf` in Payments    |
| Malformed addresses        | `viem.isAddress` on input                                   |
| Insufficient balance       | Pre-flight `balanceOf` check                                |
| Self-send / zero amount    | Contract `require`s + server checks                         |
| Session hijack             | JWT cookies are HttpOnly, SameSite=Lax, Secure in prod      |
| Memo abuse                 | 140-byte cap                                                |
| FX/escrow griefing         | Expiry refunds, payer-only release                          |

## Deployment (testnet → mainnet)

1. Fund deployer with testnet USDC (`https://faucet.circle.com`).
2. `npm run deploy:contracts` — deploys Payments + Escrow.
3. Save addresses into `.env` (`NEXT_PUBLIC_PAYMENTS_ADDRESS`, `..._ESCROW_ADDRESS`).
4. `npm run db:push && npm run build && npm start`.
5. For mainnet, swap chain id/RPC, deploy fresh contracts, rotate
   `WALLET_MASTER_KEY` to a KMS-backed key, swap SQLite → Postgres.
