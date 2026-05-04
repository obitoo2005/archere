"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface OtpInputProps {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
}

/** Apple-style segmented 6-digit code input with paste support. */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled,
  autoFocus = true,
}: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const [focused, setFocused] = useState(-1);

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  function setDigit(i: number, d: string) {
    const arr = value.padEnd(length, " ").split("");
    arr[i] = d;
    const next = arr.join("").trimEnd().slice(0, length);
    onChange(next);
    if (next.length === length) onComplete?.(next);
  }

  function handleChange(i: number, e: React.ChangeEvent<HTMLInputElement>) {
    const d = e.target.value.replace(/\D/g, "");
    if (!d) return;
    if (d.length === length) {
      // pasted full code
      onChange(d);
      onComplete?.(d);
      refs.current[length - 1]?.focus();
      return;
    }
    setDigit(i, d[d.length - 1]);
    if (i < length - 1) refs.current[i + 1]?.focus();
  }

  function handleKey(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (value[i]) {
        const arr = value.split("");
        arr[i] = "";
        onChange(arr.join("").slice(0, length));
      } else if (i > 0) {
        refs.current[i - 1]?.focus();
        const arr = value.split("");
        arr[i - 1] = "";
        onChange(arr.join("").slice(0, length));
      }
    } else if (e.key === "ArrowLeft" && i > 0) {
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < length - 1) {
      refs.current[i + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (text) {
      e.preventDefault();
      onChange(text);
      if (text.length === length) {
        onComplete?.(text);
        refs.current[length - 1]?.focus();
      } else {
        refs.current[Math.min(text.length, length - 1)]?.focus();
      }
    }
  }

  return (
    <div className="flex gap-2 justify-center" onPaste={handlePaste}>
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={length}
          disabled={disabled}
          value={value[i] ?? ""}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKey(i, e)}
          onFocus={() => setFocused(i)}
          onBlur={() => setFocused(-1)}
          className={cn(
            "h-14 w-12 sm:h-16 sm:w-14 rounded-2xl bg-white/[0.04] border text-center text-2xl font-semibold tabular-nums tracking-tight outline-none transition-all",
            "border-white/[0.08] hover:border-white/[0.14]",
            "focus:border-accent/60 focus:bg-white/[0.06] focus:shadow-[0_0_0_4px_rgba(124,255,181,0.08)]",
            value[i] && "border-white/20 bg-white/[0.06]",
            focused === i && "scale-[1.03]",
            disabled && "opacity-50"
          )}
        />
      ))}
    </div>
  );
}
