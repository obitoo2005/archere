"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "framer-motion";
import { ChevronDown, LogOut, Copy, ExternalLink, Menu, X } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { cn, shortAddr } from "@/lib/utils";
import { toast } from "sonner";

const navLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/send", label: "Send" },
  { href: "/request", label: "Request" },
  { href: "/history", label: "Activity" },
];

export function Topbar({ user }: { user?: { username: string; walletAddress: string } | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // close mobile drawer on route change
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 8));

  // Click outside to close menu
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [menuOpen]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  function copyAddr() {
    if (!user) return;
    navigator.clipboard.writeText(user.walletAddress);
    toast.success("Address copied");
  }

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        scrolled
          ? "backdrop-blur-2xl bg-[#050507]/75 shadow-[0_1px_0_0_rgba(255,255,255,0.06)]"
          : "backdrop-blur-xl bg-[#050507]/40"
      )}
    >
      <div className="mx-auto max-w-7xl flex md:grid md:grid-cols-[1fr_auto_1fr] items-center justify-between gap-4 px-5 sm:px-6 lg:px-8 h-16">
        {/* ─── Left: brand ─── */}
        <div className="flex items-center">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="relative inline-block h-7 w-7 rounded-[8px] bg-gradient-to-br from-accent to-accent2 overflow-hidden">
              <span className="absolute inset-[1px] rounded-[7px] bg-gradient-to-br from-white/30 to-transparent" />
              <span className="absolute inset-0 rounded-[8px] ring-1 ring-inset ring-white/15" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Archere</span>
          </Link>
        </div>

        {/* ─── Center: nav ─── */}
        {user ? (
          <nav className="hidden md:flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/[0.06] p-1">
            {navLinks.map((l) => {
              const active = pathname === l.href || (l.href !== "/dashboard" && pathname?.startsWith(l.href));
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "relative px-4 py-1.5 text-[13px] font-medium tracking-tight rounded-full transition-colors",
                    active ? "text-black" : "text-white/65 hover:text-white"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full bg-white shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className="relative">{l.label}</span>
                </Link>
              );
            })}
          </nav>
        ) : (
          <nav className="hidden md:flex items-center gap-8 text-[13px] text-white/65 font-medium tracking-tight">
            <Link href="/#how" className="hover:text-white transition-colors">Product</Link>
          </nav>
        )}

        {/* ─── Right: actions ─── */}
        <div className="flex items-center justify-end gap-2 sm:gap-3">
          {user ? (
            <div ref={menuRef} className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] pl-2.5 pr-3 py-1 transition-colors"
              >
                <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-accent2 to-accent text-black text-[11px] font-semibold">
                  {user.username.slice(0, 2).toUpperCase()}
                </span>
                <span className="hidden lg:inline text-[13px] font-medium tracking-tight">@{user.username}</span>
                <ChevronDown className={cn("h-3.5 w-3.5 text-white/50 transition-transform hidden sm:inline", menuOpen && "rotate-180")} />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-white/[0.08] bg-[#0c0c0e]/95 backdrop-blur-2xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] overflow-hidden"
                  >
                    <div className="p-4 border-b border-white/[0.06]">
                      <div className="text-[11px] uppercase tracking-[0.16em] text-white/40 mb-1.5">Wallet</div>
                      <div className="font-mono text-xs text-white/85 break-all leading-relaxed">
                        {user.walletAddress}
                      </div>
                    </div>
                    <div className="p-1.5">
                      <button onClick={copyAddr} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] text-white/80 hover:bg-white/[0.06] transition-colors">
                        <Copy className="h-3.5 w-3.5 text-white/50" /> Copy address
                      </button>
                      <a
                        href={`https://testnet.arcscan.app/address/${user.walletAddress}`}
                        target="_blank"
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] text-white/80 hover:bg-white/[0.06] transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-white/50" /> View on Arcscan
                      </a>
                      <div className="my-1.5 mx-3 h-px bg-white/[0.06]" />
                      <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] text-white/80 hover:bg-white/[0.06] transition-colors">
                        <LogOut className="h-3.5 w-3.5 text-white/50" /> Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="text-[13px] font-medium text-white/70 hover:text-white transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="text-[13px] font-medium text-black bg-white hover:bg-white/90 rounded-full px-4 py-1.5 transition-colors"
              >
                Get started
              </Link>
            </>
          )}

          {/* Mobile hamburger (only when logged in, since public nav is small) */}
          {user && (
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden h-9 w-9 grid place-items-center rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-white/80"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* ─── Mobile drawer ─── */}
      <AnimatePresence>
        {mobileOpen && user && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="md:hidden fixed inset-0 top-16 bg-black/40 backdrop-blur-sm z-30"
            />
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden absolute left-0 right-0 top-16 z-40 mx-3 rounded-2xl border border-white/[0.08] bg-[#0c0c0e]/95 backdrop-blur-2xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] overflow-hidden"
            >
              <nav className="p-2">
                {navLinks.map((l) => {
                  const active = pathname === l.href || (l.href !== "/dashboard" && pathname?.startsWith(l.href));
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      className={cn(
                        "block px-4 py-3 rounded-xl text-[15px] font-medium tracking-tight transition-colors",
                        active ? "bg-white text-black" : "text-white/85 hover:bg-white/[0.05]"
                      )}
                    >
                      {l.label}
                    </Link>
                  );
                })}
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
