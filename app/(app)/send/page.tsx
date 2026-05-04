"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Send, ExternalLink, ArrowRight, Loader2 } from "lucide-react";
import { GlassCard } from "@/components/ui";

export default function SendPage() {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [resolved, setResolved] = useState<{ address: string; username: string | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ hash: string } | null>(null);

  useEffect(() => {
    if (!to || to.length < 3) { setResolved(null); return; }
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/users/resolve?q=${encodeURIComponent(to)}`);
        if (r.ok) setResolved(await r.json()); else setResolved(null);
      } catch { setResolved(null); }
    }, 300);
    return () => clearTimeout(t);
  }, [to]);

  async function onSend() {
    if (!to || !amount) return toast.error("Recipient and amount required");
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/tx/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, amount, memo: memo || undefined }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "send failed");
      toast.success("Payment broadcast");
      setResult({ hash: d.hash });
      setAmount(""); setMemo("");
    } catch (e: any) {
      toast.error(e.message);
    } finally { setLoading(false); }
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <GlassCard className="!p-8">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">Send USDC</h1>
        <p className="text-sm text-white/50 mb-6">Sub-second settlement on Arc.</p>

        <div className="space-y-5">
          <div>
            <label className="label">Recipient</label>
            <input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="input mt-2 font-mono"
              placeholder="@username, email, or 0x…"
            />
            {resolved && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-2 text-xs text-white/50 flex items-center gap-2"
              >
                <span className="text-accent">●</span> Resolved →{" "}
                <span className="font-mono">{resolved.username ? `@${resolved.username}` : resolved.address}</span>
              </motion.div>
            )}
          </div>

          <div>
            <label className="label">Amount (USDC)</label>
            <div className="relative mt-2">
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input pr-16 text-2xl font-semibold tabular-nums"
                inputMode="decimal"
                placeholder="0.00"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white/40">USDC</span>
            </div>
          </div>

          <div>
            <label className="label">Memo <span className="text-white/30">(optional)</span></label>
            <input
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              className="input mt-2"
              placeholder="Dinner, invoice #422, etc."
              maxLength={140}
            />
          </div>

          <button onClick={onSend} disabled={loading} className="btn-primary w-full disabled:opacity-60">
            {loading ? (<><Loader2 className="h-4 w-4 animate-spin" /> Sending…</>) : (<><Send className="h-4 w-4" /> Send payment <ArrowRight className="h-4 w-4" /></>)}
          </button>
        </div>
      </GlassCard>

      <div className="space-y-6">
        <GlassCard className="!p-6">
          <div className="label">How sending works</div>
          <ol className="mt-4 space-y-3 text-sm text-white/60">
            <li><span className="text-white">1.</span> Resolve recipient (wallet, @user, email).</li>
            <li><span className="text-white">2.</span> Validate balance and address client-side &amp; server-side.</li>
            <li><span className="text-white">3.</span> Sign transaction with your encrypted custodial key.</li>
            <li><span className="text-white">4.</span> Broadcast to Arc — sub-second deterministic finality.</li>
          </ol>
        </GlassCard>

        {result && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <GlassCard className="!p-6 border-accent/30">
              <div className="text-sm font-medium text-accent">Payment submitted</div>
              <div className="mt-2 font-mono text-xs text-white/60 break-all">{result.hash}</div>
              <a
                href={`https://testnet.arcscan.app/tx/${result.hash}`}
                target="_blank"
                className="mt-3 inline-flex items-center gap-2 text-xs text-white/70 hover:text-white"
              >
                View on Arcscan <ExternalLink className="h-3 w-3" />
              </a>
            </GlassCard>
          </motion.div>
        )}
      </div>
    </div>
  );
}
