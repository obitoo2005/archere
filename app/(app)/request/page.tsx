"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Copy, Plus, Receipt } from "lucide-react";
import { GlassCard } from "@/components/ui";
import { formatUsdc } from "@/lib/usdc";

type Req = { id: string; code: string; amountRaw: string; memo: string | null; status: string; createdAt: string };

export default function RequestPage() {
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [list, setList] = useState<Req[]>([]);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    const r = await fetch("/api/requests");
    const d = await r.json();
    setList(d.requests ?? []);
  }
  useEffect(() => { refresh(); }, []);

  async function create() {
    if (!amount) return toast.error("Amount required");
    setLoading(true);
    try {
      const r = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, memo: memo || undefined }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "failed");
      toast.success("Request created");
      setAmount(""); setMemo("");
      await refresh();
      const url = `${location.origin}/r/${d.code}`;
      navigator.clipboard.writeText(url);
      toast.message("Link copied to clipboard", { description: url });
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <GlassCard className="!p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Request payment</h1>
        <p className="text-sm text-white/50 mb-6">Generate a shareable link. Anyone with an Archere account can pay you.</p>
        <div className="space-y-5">
          <div>
            <label className="label">Amount (USDC)</label>
            <div className="relative mt-2">
              <input value={amount} onChange={(e) => setAmount(e.target.value)} className="input pr-16 text-2xl font-semibold tabular-nums" inputMode="decimal" placeholder="0.00" />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white/40">USDC</span>
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <input value={memo} onChange={(e) => setMemo(e.target.value)} className="input mt-2" placeholder="Invoice, rent, freelance work…" maxLength={140} />
          </div>
          <button onClick={create} disabled={loading} className="btn-primary w-full disabled:opacity-60">
            <Plus className="h-4 w-4" /> {loading ? "Creating…" : "Create request"}
          </button>
        </div>
      </GlassCard>

      <GlassCard className="!p-6">
        <div className="flex items-center gap-2 label"><Receipt className="h-3.5 w-3.5" /> Your requests</div>
        {list.length === 0 ? (
          <div className="text-sm text-white/40 mt-6 text-center py-10">No requests yet.</div>
        ) : (
          <ul className="mt-4 divide-y divide-white/[0.06]">
            {list.map((r) => (
              <motion.li
                key={r.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-4 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-medium tabular-nums">${formatUsdc(r.amountRaw)} <span className="text-white/40 text-xs">USDC</span></div>
                  <div className="text-xs text-white/40">{r.memo || "—"} · <span className="uppercase tracking-wider">{r.status}</span></div>
                </div>
                <button
                  onClick={() => {
                    const url = `${location.origin}/r/${r.code}`;
                    navigator.clipboard.writeText(url);
                    toast.success("Link copied");
                  }}
                  className="btn-ghost text-xs"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy link
                </button>
              </motion.li>
            ))}
          </ul>
        )}
      </GlassCard>
    </div>
  );
}
