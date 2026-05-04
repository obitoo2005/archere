"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Send, Loader2, ExternalLink } from "lucide-react";
import { Topbar } from "@/components/topbar";
import { GlassCard } from "@/components/ui";
import { shortAddr } from "@/lib/utils";

type R = { code: string; amount: string; memo: string | null; status: string; requester: { username: string; walletAddress: string }; txHash: string | null };

export default function PayRequestPage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [me, setMe] = useState<{ username: string; walletAddress: string } | null>(null);
  const [r, setR] = useState<R | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then((d) => setMe(d.user ?? null));
    fetch(`/api/requests/${code}`).then((r) => r.json()).then((d) => !d.error && setR(d));
  }, [code]);

  async function pay() {
    if (!me) return router.push(`/login?next=/r/${code}`);
    if (!r) return;
    setLoading(true);
    try {
      const res = await fetch("/api/tx/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: r.requester.walletAddress,
          amount: r.amount,
          memo: r.memo ?? `Request ${r.code}`,
          requestCode: r.code,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "send failed");
      toast.success("Paid");
      setR({ ...r, status: "paid", txHash: d.hash });
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen">
      <Topbar user={me} />
      <div className="mx-auto max-w-md px-6 mt-24">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <GlassCard className="!p-8 text-center">
            <div className="text-xs uppercase tracking-[0.2em] text-white/40">Payment request</div>
            {!r ? (
              <div className="text-sm text-white/40 py-12">Loading…</div>
            ) : (
              <>
                <div className="mt-3 text-5xl font-semibold tracking-tight tabular-nums shimmer-text">
                  ${r.amount}
                </div>
                <div className="mt-1 text-sm text-white/40">USDC · Arc</div>
                <div className="divider my-6" />
                <div className="text-sm text-white/60">
                  to <span className="font-medium text-white">@{r.requester.username}</span>{" "}
                  <span className="font-mono text-xs text-white/40 ml-2">{shortAddr(r.requester.walletAddress)}</span>
                </div>
                {r.memo && <div className="mt-2 text-sm italic text-white/50">"{r.memo}"</div>}
                <div className="mt-6">
                  {r.status === "paid" ? (
                    <div className="text-accent text-sm flex flex-col items-center gap-2">
                      Paid ✓
                      {r.txHash && (
                        <a href={`https://testnet.arcscan.app/tx/${r.txHash}`} target="_blank" className="inline-flex items-center gap-1 text-xs text-white/60 hover:text-white">
                          View on Arcscan <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ) : (
                    <button onClick={pay} disabled={loading} className="btn-primary w-full disabled:opacity-60">
                      {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending…</> : <><Send className="h-4 w-4" /> Pay ${r.amount} USDC</>}
                    </button>
                  )}
                </div>
              </>
            )}
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
