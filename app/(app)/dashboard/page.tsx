"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowDownLeft, ArrowUpRight, Send, QrCode, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { GlassCard, StatNumber, StaggeredList, StaggerItem, Pulse } from "@/components/ui";
import { shortAddr, cn } from "@/lib/utils";
import { formatUsdc } from "@/lib/usdc";

type Me = { user: { username: string; walletAddress: string }; balance: string };
type Tx = { id: string; hash: string; from: string; to: string; amountRaw: string; memo: string | null; status: string; direction: "in" | "out"; createdAt: string };

export default function Dashboard() {
  const [me, setMe] = useState<Me | null>(null);
  const [txs, setTxs] = useState<Tx[]>([]);

  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then(setMe);
    const tick = () => fetch("/api/tx/list").then((r) => r.json()).then((d) => setTxs(d.txs ?? []));
    tick();
    const i = setInterval(tick, 6000);
    return () => clearInterval(i);
  }, []);

  if (!me?.user) return <div className="text-white/40">Loading…</div>;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <div className="text-sm text-white/40">Welcome back</div>
        <div className="text-2xl font-semibold tracking-tight">@{me.user.username}</div>
      </motion.div>

      <div className="grid md:grid-cols-3 gap-5">
        {/* Balance card */}
        <GlassCard className="md:col-span-2 !p-8 relative overflow-hidden">
          <div className="absolute -inset-12 bg-grid-fade opacity-50 pointer-events-none" />
          <div className="relative">
            <div className="flex items-center justify-between">
              <span className="label">Available balance</span>
              <span className="flex items-center gap-2 text-xs text-white/40"><Pulse /> Live · Arc</span>
            </div>
            <div className="mt-3"><StatNumber value={`$${me.balance}`} suffix="USDC" /></div>
            <div className="mt-2 text-sm text-white/40 font-mono">{me.user.walletAddress}</div>

            <div className="flex flex-wrap gap-3 mt-8">
              <Link href="/send" className="btn-primary"><Send className="h-4 w-4" /> Send</Link>
              <Link href="/request" className="btn-ghost"><ArrowDownLeft className="h-4 w-4" /> Request</Link>
              <button
                onClick={() => { navigator.clipboard.writeText(me.user.walletAddress); toast.success("Address copied"); }}
                className="btn-ghost"
              >
                <Copy className="h-4 w-4" /> Copy address
              </button>
            </div>
          </div>
        </GlassCard>

        {/* Quick actions */}
        <GlassCard className="!p-6">
          <div className="label">Quick actions</div>
          <div className="mt-4 space-y-2">
            <Link href="/send" className="flex items-center gap-3 rounded-xl px-3 py-3 bg-white/[0.03] hover:bg-white/[0.06] transition">
              <div className="h-9 w-9 rounded-lg bg-accent/15 grid place-items-center text-accent"><Send className="h-4 w-4" /></div>
              <div>
                <div className="text-sm font-medium">Send USDC</div>
                <div className="text-xs text-white/40">to a wallet, @user, or email</div>
              </div>
            </Link>
            <Link href="/request" className="flex items-center gap-3 rounded-xl px-3 py-3 bg-white/[0.03] hover:bg-white/[0.06] transition">
              <div className="h-9 w-9 rounded-lg bg-accent2/15 grid place-items-center text-accent2"><QrCode className="h-4 w-4" /></div>
              <div>
                <div className="text-sm font-medium">Create payment request</div>
                <div className="text-xs text-white/40">share a link to get paid</div>
              </div>
            </Link>
            <Link href="/history" className="flex items-center gap-3 rounded-xl px-3 py-3 bg-white/[0.03] hover:bg-white/[0.06] transition">
              <div className="h-9 w-9 rounded-lg bg-white/10 grid place-items-center"><ExternalLink className="h-4 w-4" /></div>
              <div>
                <div className="text-sm font-medium">View history</div>
                <div className="text-xs text-white/40">all your inbound &amp; outbound</div>
              </div>
            </Link>
          </div>
        </GlassCard>
      </div>

      {/* Recent activity */}
      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <div className="label">Recent activity</div>
          <Link href="/history" className="text-xs text-white/50 hover:text-white">View all →</Link>
        </div>
        {txs.length === 0 ? (
          <div className="text-sm text-white/40 py-8 text-center">No transactions yet — send your first USDC.</div>
        ) : (
          <StaggeredList>
            <ul className="divide-y divide-white/[0.06]">
              {txs.slice(0, 6).map((t) => (
                <StaggerItem key={t.id}>
                  <li className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "h-9 w-9 rounded-full grid place-items-center",
                        t.direction === "in" ? "bg-accent/15 text-accent" : "bg-white/[0.06] text-white/70"
                      )}>
                        {t.direction === "in" ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                      </div>
                      <div>
                        <div className="text-sm font-medium">
                          {t.direction === "in" ? "Received from" : "Sent to"}{" "}
                          <span className="font-mono text-white/70">{shortAddr(t.direction === "in" ? t.from : t.to)}</span>
                        </div>
                        <div className="text-xs text-white/40">
                          {t.memo || new Date(t.createdAt).toLocaleString()} · <StatusPill status={t.status} />
                        </div>
                      </div>
                    </div>
                    <div className={cn("tabular-nums text-sm font-medium", t.direction === "in" ? "text-accent" : "text-white")}>
                      {t.direction === "in" ? "+" : "−"}${formatUsdc(t.amountRaw)}
                    </div>
                  </li>
                </StaggerItem>
              ))}
            </ul>
          </StaggeredList>
        )}
      </GlassCard>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "text-yellow-300/90",
    confirmed: "text-accent",
    failed: "text-red-400",
  };
  return <span className={cn("uppercase tracking-wider text-[10px]", map[status] ?? "text-white/40")}>{status}</span>;
}
