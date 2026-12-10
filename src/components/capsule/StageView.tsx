"use client";

import React from "react";
import { Flame, Lock } from "lucide-react";
import { QrCard } from "@/components/QrCard";
import { Skeleton } from "@/components/ui";
import type { CapsuleViewState } from "@/hooks/useCapsule";

export interface StageViewProps {
  state: CapsuleViewState;
  requireCrowd: boolean;
  requireTime: boolean;
  scans: number;
  target: number;
  countdown: string;
  crowdSatisfied: boolean;
  timeSatisfied: boolean;
  plaintext: string | null;
  scanUrlForQr: string;
  errorMsg: string | null;
}

export function StageView({
  state,
  requireCrowd,
  requireTime,
  scans,
  target,
  countdown,
  crowdSatisfied,
  timeSatisfied,
  plaintext,
  scanUrlForQr,
  errorMsg,
}: StageViewProps) {
  if (state === "loading") {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col items-center justify-center gap-8 p-6">
        <Skeleton className="w-[min(60vh,85vw)] h-[min(60vh,85vw)] rounded-xl" />
        <Skeleton className="w-64 h-16" />
      </main>
    );
  }

  if (state === "open" && plaintext !== null) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-50 flex items-center justify-center p-8 sm:p-16">
        <p
          dir="auto"
          className="max-w-5xl text-center font-bold text-zinc-50 leading-tight whitespace-pre-wrap break-words text-[clamp(2rem,5vw,4.5rem)]"
        >
          {plaintext}
        </p>
      </main>
    );
  }

  if (state === "burned") {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col items-center justify-center gap-6 p-8 text-center">
        <Flame className="w-16 h-16 text-rose-500" aria-hidden="true" />
        <p className="text-display font-bold text-zinc-50">
          This message has already been read.
        </p>
      </main>
    );
  }

  if (state === "missing" || state === "missing_key" || state === "error") {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col items-center justify-center gap-6 p-8 text-center">
        <Lock className="w-16 h-16 text-zinc-400" aria-hidden="true" />
        <p className="text-display font-bold text-zinc-50">
          {state === "missing_key"
            ? "This link is incomplete"
            : errorMsg || "Capsule unavailable"}
        </p>
      </main>
    );
  }

  const promptLine =
    requireCrowd && !crowdSatisfied
      ? "Scan together to unlock"
      : requireTime && !timeSatisfied
      ? `Opens in ${countdown}`
      : "Scan to reveal";

  return (
    <main className="h-screen overflow-hidden bg-zinc-950 text-zinc-50 flex flex-col items-center justify-center gap-3 sm:gap-5 p-4 sm:p-6 text-center">
      {scanUrlForQr && (
        <QrCard
          value={scanUrlForQr}
          size={420}
          alt="Stage QR code to scan"
          className="p-4 sm:p-5"
          imgClassName="w-[min(60vh,80vw)] h-[min(60vh,80vw)]"
        />
      )}

      {requireCrowd && (
        <p className="text-[min(18vw,16vh)] font-bold leading-none tabular-nums text-knot-emerald">
          {scans}/{target}
        </p>
      )}

      {!requireCrowd && requireTime && (
        <p className="text-[min(18vw,16vh)] font-bold leading-none tabular-nums text-amber-500">
          {countdown}
        </p>
      )}

      <p className="text-title sm:text-heading font-medium text-zinc-300">
        {promptLine}
      </p>
    </main>
  );
}
