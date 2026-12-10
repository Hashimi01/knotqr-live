"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

export interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-lg bg-zinc-900 border border-knot-emerald text-zinc-50 flex items-center gap-2.5"
    >
      <CheckCircle2
        className="w-5 h-5 text-knot-emerald shrink-0"
        aria-hidden="true"
      />
      <span className="text-body font-medium whitespace-nowrap">{message}</span>
    </div>
  );
}

export function useToast(durationMs = 2400) {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), durationMs);
    return () => window.clearTimeout(timer);
  }, [message, durationMs]);

  const showToast = useCallback((text: string) => {
    setMessage(text);
  }, []);

  return { toastMessage: message, showToast };
}
