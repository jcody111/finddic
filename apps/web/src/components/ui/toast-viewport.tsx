"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useLexoraStore } from "@/store/use-lexora-store";
import { cn } from "@/lib/utils";

export function ToastViewport() {
  const toasts = useLexoraStore((s) => s.toasts);
  const dismiss = useLexoraStore((s) => s.dismissToast);

  return (
    <div className="fixed bottom-20 md:bottom-5 end-4 z-[60] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className={cn(
              "pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-lg text-sm text-[var(--fg)] max-w-xs",
            )}
          >
            {toast.tone === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
            ) : toast.tone === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--danger)]" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            )}
            <span className="flex-1 text-xs font-medium">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
