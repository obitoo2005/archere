"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Topbar } from "@/components/topbar";
import { OtpInput } from "@/components/otp-input";

type Step = "form" | "verify";

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("form");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [ticket, setTicket] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [code, setCode] = useState("");

  async function submitForm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: fd.get("email"),
          username: fd.get("username"),
          password: fd.get("password"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "Signup failed");
      setTicket(data.ticket);
      setMaskedEmail(data.email);
      setStep("verify");
      toast.success("Code sent to your email");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode(fullCode: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket, code: fullCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Invalid code");
      toast.success("Wallet created. Welcome to Archere.");
      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message);
      setCode("");
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setResending(true);
    try {
      const res = await fetch("/api/auth/otp/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to resend");
      setTicket(data.ticket);
      setCode("");
      toast.success("New code sent");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Topbar />
      <div className="mx-auto max-w-md px-6 mt-24 sm:mt-32">
        <AnimatePresence mode="wait">
          {step === "form" ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-transparent p-8">
                <h1 className="text-3xl font-semibold tracking-tight">Create your wallet</h1>
                <p className="mt-2 text-sm text-white/50">No seed phrase. No installs. Just an account.</p>

                <form onSubmit={submitForm} className="mt-8 space-y-4">
                  <div>
                    <label className="label">Email</label>
                    <input name="email" type="email" required className="input mt-2" placeholder="you@company.com" />
                  </div>
                  <div>
                    <label className="label">Username</label>
                    <input name="username" required minLength={3} pattern="[a-zA-Z0-9_]+" className="input mt-2" placeholder="satoshi" />
                  </div>
                  <div>
                    <label className="label">Password</label>
                    <input name="password" type="password" required minLength={8} className="input mt-2" placeholder="At least 8 characters" />
                  </div>
                  <button disabled={loading} className="btn-primary w-full mt-2 disabled:opacity-60">
                    {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending code…</> : "Continue"}
                  </button>
                </form>

                <div className="divider my-6" />
                <p className="text-sm text-white/50 text-center">
                  Already have an account?{" "}
                  <Link href="/login" className="text-accent hover:underline">Sign in</Link>
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="verify"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-transparent p-8">
                <button
                  onClick={() => { setStep("form"); setCode(""); }}
                  className="text-xs text-white/50 hover:text-white inline-flex items-center gap-1 mb-6"
                >
                  <ArrowLeft className="h-3 w-3" /> Back
                </button>
                <h1 className="text-3xl font-semibold tracking-tight">Check your email</h1>
                <p className="mt-2 text-sm text-white/55 leading-relaxed">
                  We sent a 6-digit code to <span className="text-white font-medium">{maskedEmail}</span>.
                  Enter it below to verify and create your wallet.
                </p>

                <div className="mt-8">
                  <OtpInput value={code} onChange={setCode} onComplete={verifyCode} disabled={loading} />
                </div>

                {loading && (
                  <div className="mt-6 flex items-center justify-center gap-2 text-sm text-white/50">
                    <Loader2 className="h-4 w-4 animate-spin" /> Verifying…
                  </div>
                )}

                <div className="mt-8 text-center text-sm text-white/50">
                  Didn't get it?{" "}
                  <button
                    onClick={resend}
                    disabled={resending}
                    className="text-accent hover:underline disabled:opacity-60"
                  >
                    {resending ? "Resending…" : "Resend code"}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
