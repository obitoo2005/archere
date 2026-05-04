import { NextResponse, type NextRequest } from "next/server";

/**
 * Security headers applied to every response.
 *
 * CSP is intentionally pragmatic — it allows inline styles (Tailwind/Next),
 * the Inter font from Google Fonts, and Resend tracking pixels. Tighten further
 * for a hardened production build.
 */
function securityHeaders(): Record<string, string> {
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // Next.js requires unsafe-inline for hydration scripts
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://*.arc.network https://rpc.arc-testnet.network https://testnet-rpc.arc.network https://api.resend.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "upgrade-insecure-requests",
  ].join("; ");

  return {
    "Content-Security-Policy": csp,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    "X-DNS-Prefetch-Control": "on",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  };
}

export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(securityHeaders())) {
    res.headers.set(k, v);
  }
  return res;
}

export const config = {
  // Apply to all routes EXCEPT static assets
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
