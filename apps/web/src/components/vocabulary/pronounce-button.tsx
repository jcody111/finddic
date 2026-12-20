"use client";

import React, { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function PronounceButton({
  term,
  label = "Pronounce",
  size = "sm",
  className,
}: {
  term: string;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  if (!supported || !term.trim()) return null;

  const handleSpeak = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(term);
      utter.lang = "en-US";
      utter.rate = 0.92;
      utter.onstart = () => setSpeaking(true);
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeaking(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSpeak}
      title={label}
      aria-label={label}
      className={cn(
        "inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)]/40 transition-colors cursor-pointer shrink-0",
        size === "sm" ? "h-8 w-8" : "h-9 w-9",
        speaking && "text-[var(--accent)] border-[var(--accent)] bg-[var(--accent-soft)]",
        className,
      )}
    >
      <Volume2 className={cn(size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4")} />
    </button>
  );
}
