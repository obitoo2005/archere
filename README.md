# Archere — Global USDC Payments on Arc

Premium global payments app on the Arc blockchain. Send, receive, and track USDC
payments with sub-second deterministic finality and stablecoin-denominated gas.

## Stack

- **Frontend + API:** Next.js 14 (App Router), Tailwind, framer-motion, sonner
- **Chain:** Arc Testnet (chain id `5042002`) via [viem](https://viem.sh)
- **Wallets:** Custodial EVM wallets, AES-256-GCM encrypted keys
- **DB:** Prisma + SQLite (swap to Postgres by changing one line)
- **Contracts:** Solidity 0.8.24 (`Payments`, `Escrow`), compiled with `solc`

## Quick start

```bash
# 1. Install
npm install

# 2. Configure env
cp .env.example .env
# generate WALLET_MASTER_KEY and AUTH_SECRET (32 bytes each, hex)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 3. Init DB
npm run db:push

# 4. (Optional) Deploy contracts to Arc Testnet
#    Get testnet USDC from https://faucet.circle.com (Arc Testnet)
#    Set DEPLOYER_PRIVATE_KEY in .env, then:
npm run deploy:contracts
# copy the printed addresses into .env (NEXT_PUBLIC_PAYMENTS_ADDRESS, NEXT_PUBLIC_ESCROW_ADDRESS)

# 5. Run
npm run dev
```

If `NEXT_PUBLIC_PAYMENTS_ADDRESS` is empty, payments fall back to a direct
USDC ERC-20 transfer (no memo logging on-chain). With it set, payments go
through the `Payments` contract for richer events.

## Project layout

```
contracts/        Solidity source (Payments.sol, Escrow.sol)
prisma/           DB schema
scripts/deploy.ts Compile + deploy contracts via solc + viem
lib/
  chain.ts        viem clients, Arc chain config, addresses
  wallet.ts       AES-GCM key encryption, key/account generation
  usdc.ts         ABI helpers, parse/format
  payments.ts     sendUSDC service (validates, signs, broadcasts, watches)
  auth.ts         JWT session cookies
  db.ts           Prisma client
app/              Next.js App Router (pages + API routes)
components/       Premium dark UI components
```

## Example transaction flow

1. User opens **/send**, types `@sara`, $50.
2. Frontend hits `GET /api/users/resolve?q=sara` → returns wallet address.
3. User clicks **Send**, frontend POSTs to `/api/tx/send`.
4. Server: `requireUser()` → resolves recipient → `sendUSDC()`:
   - Validates address & amount.
   - Reads on-chain USDC balance, ensures sufficient funds.
   - Decrypts user's private key (AES-GCM).
   - If first send through `Payments`, lazily approves USDC max.
   - Calls `Payments.pay(to, amount, ref, memo)`.
   - Inserts `Tx` row as `pending`.
   - Spawns async watcher → updates to `confirmed`/`failed`.
5. UI polls `/api/tx/list` (every 5s) to refresh statuses.

## Deploy to Arc Testnet (contracts)

```bash
# 1. Fund deployer with testnet USDC: https://faucet.circle.com
# 2. Set DEPLOYER_PRIVATE_KEY in .env
npm run deploy:contracts

# Output:
#   Payments tx: 0x...
#   Payments address: 0x...
#   Escrow tx: 0x...
#   Escrow address: 0x...
# Copy addresses into NEXT_PUBLIC_PAYMENTS_ADDRESS / NEXT_PUBLIC_ESCROW_ADDRESS
```

## Security notes

- **Private keys** are AES-256-GCM encrypted at rest with a server-side master key.
  For production, move this to a KMS (AWS KMS, Circle Wallets) and never let
  plaintext keys leave the HSM boundary.
- **Address validation** via `viem`'s `isAddress`.
- **Balance check** before broadcast.
- **Replay/double-spend** protection is enforced by USDC + Arc consensus.
  The `Payments` contract additionally tracks per-sender app-level nonces.
- **Auth** uses signed HTTP-only JWT cookies (`jose`, HS256).
- **Memos** capped at 140 bytes on-chain.

## API surface

| Method | Path                       | Purpose                              |
|--------|----------------------------|--------------------------------------|
| POST   | `/api/auth/signup`         | create user + custodial wallet       |
| POST   | `/api/auth/login`          | start session                        |
| POST   | `/api/auth/logout`         | end session                          |
| GET    | `/api/me`                  | current user + on-chain balance      |
| GET    | `/api/users/resolve?q=`    | resolve username/email/0x → address  |
| POST   | `/api/tx/send`             | send USDC                            |
| GET    | `/api/tx/list`             | recent payments (auto-refreshes status) |
| POST   | `/api/requests`            | create payment request               |
| GET    | `/api/requests`            | list your payment requests           |
| GET    | `/api/requests/:code`      | look up a request by code            |

## Roadmap

- FX between USDC ↔ EURC ↔ USYC via Arc StableFX
- Recurring payments (subscriptions/payroll) using delegated allowances
- Payment splitting via `Payments.paySplit()`
- Plug Circle Wallets for KMS-grade key management
- Webhooks API for third-party integrations
