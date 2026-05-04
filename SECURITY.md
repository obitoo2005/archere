# Archere Security Posture

A snapshot of every defensive measure currently in place. Read this before
opening the app to mainnet money.

## 1. Authentication

| Layer | Implementation | File |
|---|---|---|
| Password storage | bcrypt cost 12 | `lib/auth.ts`, `app/api/auth/signup/route.ts` |
| Session | JWT (HS256), HttpOnly + SameSite=Lax + `secure` in prod, 30-day TTL | `lib/auth.ts` |
| Email OTP | 6-digit code, sha256 hashed at rest, 10-min TTL, 5-attempt cap, single-use | `lib/otp.ts`, `prisma/schema.prisma` (`EmailOtp`) |
| Two-step signup | Password + username **never** create a user row until email is verified — pending data lives in the OTP `context` field | `app/api/auth/signup/*` |
| Two-step login | Password verified first, then OTP — defends against email-bomb spray (no email is sent for wrong passwords) | `app/api/auth/login/*` |
| Constant-time compare | `bcrypt.compare` is run even when user doesn't exist | `app/api/auth/login/route.ts` |
| Email enumeration | Login response masks email (`u****@example.com`) | `app/api/auth/login/route.ts` |

## 2. Rate limiting

Sliding-window in-memory limiter. Swap `lib/ratelimit.ts` for Upstash/Redis on
multi-instance deployments — same API.

| Endpoint | Limit | Key |
|---|---|---|
| `POST /api/auth/signup` | 5 / hour | per IP |
| `POST /api/auth/signup` | 3 / day | per email |
| `POST /api/auth/login` | 10 / 15 min | per IP |
| `POST /api/auth/login` | 8 / 15 min | per identifier (username/email) |
| `POST /api/auth/{signup,login}/verify` | 20 / 15 min | per IP |
| `POST /api/auth/otp/resend` | 3 / 15 min | per IP |
| `POST /api/auth/otp/resend` | 5 / hour | per email |
| `POST /api/tx/send` | 60 / minute | per IP |
| `POST /api/tx/send` | 20 / minute | per user |

All 429s return `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`,
`X-RateLimit-Reset` headers.

OTP itself has its own 5-attempt cap independent of the IP limiter — even if
an attacker rotates IPs, the ticket invalidates after 5 wrong codes.

## 3. Wallet & key custody

| Concern | Mitigation |
|---|---|
| Private key at rest | AES-256-GCM, per-record IV, master key from `WALLET_MASTER_KEY` env |
| Key in transit | Decrypted only in-memory inside `lib/payments.ts` for one signing op |
| Production custody | **TODO before mainnet:** swap to AWS KMS / Circle Wallets / HSM. The current scheme is fine for a hackathon, not for end-user funds. |

## 4. On-chain safety

| Concern | Mitigation |
|---|---|
| Address validation | `viem.isAddress` on every recipient |
| Self-send | Rejected at API and contract layer |
| Insufficient balance | Pre-flight `balanceOf` read |
| Replay / double-spend | USDC ERC-20 + EVM nonce + per-sender `nonceOf` in `Payments` contract |
| Memo abuse | 140-byte cap |
| Approve-and-forget | One-time `approve(maxUint256)` per user; sends are 1 tx each |

## 5. HTTP / browser hardening

Set globally via `middleware.ts`:

| Header | Value |
|---|---|
| `Content-Security-Policy` | Strict default-src 'self'; explicit allow-list for fonts (`fonts.gstatic.com`), inline styles (Tailwind needs them), and Resend |
| `X-Frame-Options` | `DENY` (no clickjacking) |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | Disables camera, mic, geo, FLoC |
| `Strict-Transport-Security` | 2-year HSTS w/ preload (production over HTTPS) |

CSRF: state-changing endpoints are POST + same-site cookies + same-origin
fetch — adequate for SameSite=Lax. For cross-origin embeds, add a CSRF token.

## 6. Input validation

Every API body is validated with `zod`. Anything that fails returns 400 before
touching the DB.

## 7. Secrets & config

| Variable | Purpose | Notes |
|---|---|---|
| `AUTH_SECRET` | JWT signing | 32-byte hex required, rotate quarterly |
| `WALLET_MASTER_KEY` | AES-GCM master key | **NEVER** commit. Rotate via re-encrypt migration. |
| `DEPLOYER_PRIVATE_KEY` | Contract deploys only | NOT user funds. Hot wallet on testnet only. |
| `DATABASE_URL` | Prisma | Use Postgres + TLS in prod |
| `RESEND_API_KEY` | Email | Optional in dev (codes log to console) |

`.env` is `.gitignore`d. `.env.example` ships placeholders.

## 8. What's still TODO before mainnet

Ranked by impact:

1. **KMS-backed key custody** — replace AES-GCM-with-env-key with AWS KMS, GCP KMS, or Circle Wallets. Today, a DB dump + `.env` leak = total compromise.
2. **TOTP / WebAuthn step-up on send** — require a second factor for transactions above a threshold (e.g. >$100).
3. **Withdrawal address allow-list** — let users mark trusted recipients; require step-up auth for new addresses.
4. **Distributed rate limiter** — swap in-memory store for Redis if you scale beyond one instance.
5. **Anomaly detection** — flag unusual send patterns (geo, time-of-day, amount, recipient novelty).
6. **Audit logging** — append-only log of every privileged action (login, send, key access).
7. **External pen test** — before any real money moves.
8. **Smart-contract audit** — `Payments.sol` and `Escrow.sol` are simple but have not been audited.
9. **Bug bounty program** — once audited, open up.

## 9. Threat model summary

| Threat | Coverage |
|---|---|
| Credential stuffing | ✅ Per-IP + per-identifier rate limit + email OTP |
| Brute-force password | ✅ bcrypt + rate limit + 8/15min lockout |
| Email enumeration | ✅ Masked response; same timing for valid/invalid |
| OTP brute force | ✅ 5-attempt cap, 10-min TTL, single-use |
| Session theft | ✅ HttpOnly + SameSite + Secure (prod) |
| Clickjacking | ✅ X-Frame-Options DENY + frame-ancestors 'none' |
| XSS | ⚠️ React's escaping + CSP (loose due to Next inline scripts). Audit before mainnet. |
| CSRF | ✅ SameSite cookies + same-origin fetch |
| MITM | ✅ HSTS in prod |
| Replay (chain) | ✅ EVM nonce + Payments contract nonce |
| Insufficient funds | ✅ Pre-flight balance check |
| Self-send | ✅ API + contract reject |
| Database leak | ⚠️ Wallet keys are encrypted but master key is in env. KMS migration is the priority fix. |
| OTP email spam | ✅ Per-IP + per-email resend caps |
