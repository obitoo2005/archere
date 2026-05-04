"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import { GlassCard } from "@/components/ui";
import { cn, shortAddr } from "@/lib/utils";
import { formatUsdc } from "@/lib/usdc";

type Tx = { id: string; hash: string; from: string; to: string; amountRaw: string; memo: string | null; status: string; direction: "in" | "out"; createdAt: string };

export default function HistoryPage() {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");

  useEffect(() => {
    const tick = () => fetch("/api/tx/list").then((r) => r.json()).then((d) => setTxs(d.txs ?? []));
    tick();
    const i = setInterval(tick, 5000);
    return () => clearInterval(i);
  }, []);

  const filtered = txs.filter((t) => filter === "all" || t.direction === filter);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Transaction history</h1>
        <div className="flex gap-1 rounded-full bg-white/[0.04] border border-white/10 p-1">
          {(["all", "in", "out"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs uppercase tracking-wider transition",
                filter === f ? "bg-white/15 text-white" : "text-white/50 hover:text-white"
              )}
            >
              {f === "all" ? "All" : f === "in" ? "Received" : "Sent"}
            </button>
          ))}
        </div>
      </div>

      <GlassCard>
        {filtered.length === 0 ? (
          <div className="text-sm text-white/40 py-16 text-center">No transactions match this filter.</div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {filtered.map((t, i) => (
              <motion.li
                key={t.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
                className="flex items-center justify-between py-4"
              >
                <div className="flex items-center gap-3">
                  <div className={cn("h-10 w-10 rounded-full grid place-items-center",
                    t.direction === "in" ? "bg-accent/15 text-accent" : "bg-white/[0.06] text-white/70"
                  )}>
                    {t.direction === "in" ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="text-sm font-medium">
                      {t.direction === "in" ? "Received from" : "Sent to"}{" "}
                      <span className="font-mono text-white/70">{shortAddr(t.direction === "in" ? t.from : t.to)}</span>
                    </div>
                    <div className="text-xs text-white/40 flex items-center gap-2">
                      <span>{new Date(t.createdAt).toLocaleString()}</span>
                      {t.memo && <><span>·</span><span className="italic">{t.memo}</span></>}
                      <span>·</span>
                      <a href={`https://testnet.arcscan.app/tx/${t.hash}`} target="_blank" className="hover:text-white inline-flex items-center gap-1">
                        explorer <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={cn("tabular-nums font-medium", t.direction === "in" ? "text-accent" : "text-white")}>
                    {t.direction === "in" ? "+" : "−"}${formatUsdc(t.amountRaw)}
                  </div>
                  <div className={cn(
                    "uppercase tracking-wider text-[10px]",
                    t.status === "confirmed" ? "text-accent" :
                    t.status === "pending" ? "text-yellow-300/90" : "text-red-400"
                  )}>{t.status}</div>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </GlassCard>
    </div>
  );
}
