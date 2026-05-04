import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM ?? "Archere <onboarding@resend.dev>";
const resend = apiKey ? new Resend(apiKey) : null;

export async function sendOtpEmail(opts: { to: string; code: string; purpose: "signup" | "login" }) {
  const subject =
    opts.purpose === "signup"
      ? `Your Archere verification code: ${opts.code}`
      : `Your Archere sign-in code: ${opts.code}`;

  const html = `
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif;background:#0a0a0c;color:#e8e8ec;padding:48px 24px;">
    <div style="max-width:460px;margin:0 auto;background:#111114;border:1px solid rgba(255,255,255,0.06);border-radius:20px;padding:40px;">
      <div style="display:inline-block;height:28px;width:28px;border-radius:8px;background:linear-gradient(135deg,#7CFFB5,#5B8DEF);margin-bottom:24px;"></div>
      <h1 style="margin:0 0 12px;font-size:20px;font-weight:600;letter-spacing:-0.02em;">
        ${opts.purpose === "signup" ? "Welcome to Archere" : "Sign in to Archere"}
      </h1>
      <p style="color:#9a9aa3;font-size:14px;line-height:1.5;margin:0 0 28px;">
        Use this code to ${opts.purpose === "signup" ? "verify your email and create your wallet" : "sign in to your account"}. It expires in 10 minutes.
      </p>
      <div style="font-size:36px;font-weight:600;letter-spacing:0.4em;background:#0a0a0c;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:18px 24px;text-align:center;font-variant-numeric:tabular-nums;">
        ${opts.code}
      </div>
      <p style="color:#5a5a63;font-size:12px;line-height:1.5;margin:28px 0 0;">
        Didn't request this? You can safely ignore this email.
      </p>
    </div>
  </div>`;

  // Dev fallback: log code to console if no API key configured
  if (!resend) {
    console.log("\n┌──────────────────────────────────────────────────────");
    console.log(`│  📧  OTP EMAIL (dev mode — RESEND_API_KEY not set)`);
    console.log(`│  To: ${opts.to}`);
    console.log(`│  Purpose: ${opts.purpose}`);
    console.log(`│  Code: ${opts.code}`);
    console.log("└──────────────────────────────────────────────────────\n");
    return { id: "dev-mode" };
  }

  const r = await resend.emails.send({ from, to: opts.to, subject, html });
  if (r.error) throw new Error(`email send failed: ${r.error.message}`);
  return { id: r.data?.id };
}
