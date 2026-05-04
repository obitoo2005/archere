"use client";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";
import * as React from "react";

type GlassCardProps = React.HTMLAttributes<HTMLDivElement> & { hover?: boolean };

export function GlassCard({ className, children, hover = false, ...rest }: GlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      whileHover={hover ? { y: -3, transition: { duration: 0.25 } } : undefined}
      className={cn("glass p-6", hover && "transition-shadow hover:shadow-[0_30px_80px_-30px_rgba(124,255,181,0.25)]", className)}
      {...(rest as any)}
    >
      {children}
    </motion.div>
  );
}

/** Animated $ amount that smoothly counts to the target. */
export function StatNumber({ value, suffix = "" }: { value: string; suffix?: string }) {
  const numeric = parseFloat(value.replace(/[^0-9.]/g, "")) || 0;
  const prefix = value.replace(/[0-9.,\-]/g, "").trim() === "$" ? "$" : "";

  const mv = useMotionValue(0);
  const spring = useSpring(mv, { stiffness: 60, damping: 20, mass: 0.6 });
  const display = useTransform(spring, (v) =>
    v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );

  React.useEffect(() => { mv.set(numeric); }, [numeric, mv]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="text-5xl md:text-6xl font-semibold tracking-tight tabular-nums flex items-baseline gap-2"
    >
      <span className="shimmer-text">
        {prefix}
        <motion.span>{display}</motion.span>
      </span>
      {suffix && <span className="text-white/40 text-2xl font-normal">{suffix}</span>}
    </motion.div>
  );
}

/** Apple-style: section/element fades + slides up on scroll into view. */
export function Reveal({
  children,
  delay = 0,
  y = 30,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function Pulse() {
  return (
    <span className="relative inline-flex h-2 w-2">
      <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-60 animate-ping" />
      <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
    </span>
  );
}

export function StaggeredList({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.06, delayChildren: delay } },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 10 },
        show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
