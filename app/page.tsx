import Link from "next/link";
import { Topbar } from "@/components/topbar";
import { currentUser } from "@/lib/auth";
import { ArrowRight, Globe, Lock, Zap, Layers, Send, ChevronRight } from "lucide-react";
import { Reveal } from "@/components/ui";

export default async function Home() {
  const user = await currentUser();

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      <Topbar user={user ? { username: user.username, walletAddress: user.walletAddress } : null} />

      {/* ─── HERO ──────────────────────────────────────────── */}
      <section className="relative px-6 pt-32 md:pt-44 pb-32 md:pb-48 text-center">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm md:text-base font-medium text-accent tracking-tight mb-5">
            Archere
          </p>
          <h1 className="font-semibold tracking-tightest-3 leading-[0.95] text-[44px] sm:text-[68px] md:text-[96px] lg:text-[112px]">
            Money, at the
            <br />
            <span className="shimmer-text">speed of light.</span>
          </h1>
          <p className="mt-6 sm:mt-8 text-lg sm:text-xl md:text-2xl text-white/60 max-w-2xl mx-auto leading-snug tracking-tight">
            Send USDC anywhere on earth. Sub-second finality. Stablecoin gas.
            Built on Arc.
          </p>
          <div className="mt-10 sm:mt-12 flex items-center justify-center gap-6 text-base flex-wrap">
            <Link href={user ? "/dashboard" : "/signup"} className="text-accent hover:text-white transition-colors flex items-center gap-1 font-medium">
              {user ? "Go to dashboard" : "Get started"} <ChevronRight className="h-4 w-4" />
            </Link>
            <Link href="#how" className="text-white/70 hover:text-white transition-colors flex items-center gap-1 font-medium">
              Learn more <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── BIG PRODUCT FRAME ─────────────────────────────── */}
      <Reveal>
        <section className="px-6 pb-32 md:pb-48">
          <div className="relative mx-auto max-w-5xl">
            <div className="absolute -inset-x-20 -inset-y-10 bg-grid-fade rounded-[40px] opacity-50 pointer-events-none" />
            <div className="relative rounded-[28px] border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-transparent p-1 backdrop-blur-2xl shadow-[0_60px_120px_-40px_rgba(0,0,0,0.7)]">
              <div className="rounded-[24px] bg-[#0a0a0c] p-6 sm:p-10 md:p-16">
                <div className="flex items-center justify-between mb-8 sm:mb-12 gap-4">
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-[0.2em] text-white/40">Available</div>
                    <div className="mt-3 font-semibold tracking-tightest-3 text-5xl sm:text-6xl md:text-8xl tabular-nums">
                      <span className="shimmer-text">$12,480</span>
                      <span className="text-white/30">.26</span>
                    </div>
                    <div className="mt-2 text-sm text-white/40">USDC · Arc Testnet</div>
                  </div>
                  <div className="hidden md:flex items-center gap-3">
                    <div className="btn-primary">
                      <Send className="h-4 w-4" /> Send
                    </div>
                  </div>
                </div>
                <div className="divider" />
                <div className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 text-left">
                  {[
                    { label: "Sent to @sara", sub: "0.8s · confirmed", amt: "−$240.00", tone: "text-white" },
                    { label: "Received from @lee", sub: "2m · confirmed", amt: "+$1,820.00", tone: "text-accent" },
                    { label: "Sent to 0xa1c…f29", sub: "12m · confirmed", amt: "−$60.00", tone: "text-white" },
                  ].map((r) => (
                    <div key={r.label} className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-5">
                      <div className="text-sm font-medium tracking-tight">{r.label}</div>
                      <div className="text-xs text-white/40 mt-0.5">{r.sub}</div>
                      <div className={`mt-4 text-xl font-semibold tabular-nums tracking-tight ${r.tone}`}>{r.amt}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* ─── SECTION: GLOBAL ───────────────────────────────── */}
      <Reveal>
        <section className="px-6 py-24 sm:py-32 md:py-48 text-center">
          <p className="text-sm font-medium text-accent2 tracking-tight mb-5">Global</p>
          <h2 className="font-semibold tracking-tightest-3 leading-[1] text-4xl sm:text-5xl md:text-7xl max-w-4xl mx-auto">
            Borders are an illusion.
            <br />
            <span className="text-white/40">So is waiting three days.</span>
          </h2>
          <p className="mt-8 text-lg md:text-xl text-white/60 max-w-2xl mx-auto leading-snug tracking-tight">
            One USDC. One internet. One settlement layer. From Lagos to Lima in
            under a second — for cents.
          </p>
        </section>
      </Reveal>

      {/* ─── SECTION: STATS ────────────────────────────────── */}
      <section className="px-6 py-24 md:py-32 border-y border-white/[0.06]">
        <Reveal>
          <div className="mx-auto max-w-6xl grid md:grid-cols-3 gap-y-12 md:gap-y-0 text-center">
            {[
              { big: "0.8s", sub: "Median finality on Arc" },
              { big: "$0.001", sub: "Typical fee per payment" },
              { big: "24/7", sub: "Settlement, no banking hours" },
            ].map((s, i) => (
              <Reveal key={s.big} delay={i * 0.1}>
                <div>
                  <div className="font-semibold tracking-tightest-3 text-5xl sm:text-6xl md:text-7xl tabular-nums shimmer-text">
                    {s.big}
                  </div>
                  <div className="mt-3 text-sm md:text-base text-white/50 tracking-tight">{s.sub}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ─── SECTION: FEATURES ─────────────────────────────── */}
      <section id="how" className="px-6 py-32 md:py-48">
        <Reveal>
          <div className="text-center mb-16 sm:mb-20">
            <p className="text-sm font-medium text-accent tracking-tight mb-5">Engineered</p>
            <h2 className="font-semibold tracking-tightest-3 leading-[1] text-4xl sm:text-5xl md:text-7xl max-w-4xl mx-auto">
              Built like a payment
              <br />
              <span className="text-white/40">should have been.</span>
            </h2>
          </div>
        </Reveal>

        <div className="mx-auto max-w-6xl grid md:grid-cols-2 gap-5">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={(i % 2) * 0.08}>
              <div className="group relative rounded-3xl border border-white/[0.06] bg-gradient-to-b from-white/[0.04] to-white/[0.01] p-7 sm:p-10 transition-all duration-500 hover:border-white/[0.12] hover:from-white/[0.06]">
                <f.icon className="h-7 w-7 text-accent mb-5 sm:mb-6 transition-transform duration-500 group-hover:scale-110" />
                <div className="text-xl sm:text-2xl md:text-3xl font-semibold tracking-tight mb-3">{f.title}</div>
                <div className="text-base text-white/55 leading-relaxed tracking-tight max-w-md">{f.desc}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ─── CTA ───────────────────────────────────────────── */}
      <Reveal>
        <section className="px-6 py-24 sm:py-32 md:py-48 text-center">
          <h2 className="font-semibold tracking-tightest-3 leading-[1] text-4xl sm:text-5xl md:text-8xl max-w-4xl mx-auto">
            Move money.
            <br />
            <span className="shimmer-text">Move the world.</span>
          </h2>
          <div className="mt-12">
            <Link href={user ? "/dashboard" : "/signup"} className="btn-primary text-base px-7 py-3.5">
              {user ? "Open dashboard" : "Create your wallet"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </Reveal>

      <footer className="border-t border-white/5 py-8 px-6 text-center text-xs text-white/30">
        Built on Arc · USDC native gas · {new Date().getFullYear()} Archere
      </footer>
    </div>
  );
}

const features = [
  {
    icon: Zap,
    title: "Instant by design.",
    desc: "Sub-second deterministic finality on Arc. The moment you tap send, the money is there.",
  },
  {
    icon: Globe,
    title: "Global by default.",
    desc: "USDC moves at internet speed. No correspondent banks. No SWIFT. No FX surprises.",
  },
  {
    icon: Lock,
    title: "Secure by construction.",
    desc: "AES-256 encrypted custodial keys. On-chain settlement. Replay-protected. Built like a vault.",
  },
  {
    icon: Layers,
    title: "Pay anyone.",
    desc: "Send to @username, email, or any EVM wallet. Generate shareable payment links in a tap.",
  },
];
