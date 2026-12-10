"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Flame,
  KeyRound,
  Lock,
  Network,
  Users,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Skeleton,
  getButtonClasses,
} from "@/components/ui";
import type { CapsuleViewState } from "@/hooks/useCapsule";

export interface CapsuleStatesProps {
  state: CapsuleViewState;
  requireCrowd: boolean;
  requireTime: boolean;
  livePresence: boolean;
  scans: number;
  target: number;
  countdown: string;
  crowdSatisfied: boolean;
  timeSatisfied: boolean;
  plaintext: string | null;
  errorMsg: string | null;
  revealing: boolean;
  relockedNotice: boolean;
  bridgeHref: string;
  onRevealOnce: () => void;
  onRetry: () => void;
}

function CrowdProgressRing({ scans, target }: { scans: number; target: number }) {
  const safeTarget = Math.max(1, target);
  const progress = Math.min(1, scans / safeTarget);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
      <svg
        viewBox="0 0 128 128"
        className="w-36 h-36 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="#27272A"
          strokeWidth="8"
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="#3ECF8E"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <Users className="w-8 h-8 text-knot-emerald" aria-hidden="true" />
      </div>
    </div>
  );
}

export function CapsuleStates({
  state,
  requireCrowd,
  requireTime,
  livePresence,
  scans,
  target,
  countdown,
  crowdSatisfied,
  timeSatisfied,
  plaintext,
  errorMsg,
  revealing,
  relockedNotice,
  bridgeHref,
  onRevealOnce,
  onRetry,
}: CapsuleStatesProps) {
  if (state === "loading") {
    return (
      <Card className="space-y-5 py-8" aria-busy="true" aria-label="Loading capsule">
        <Skeleton className="w-16 h-16 rounded-full mx-auto" />
        <Skeleton className="h-8 w-48 mx-auto" />
        <Skeleton className="h-5 w-64 mx-auto" />
        <Skeleton className="h-12 w-full" />
      </Card>
    );
  }

  if (state === "missing_key") {
    return (
      <Card className="text-center py-10 px-6 flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center text-amber-500">
          <KeyRound className="w-12 h-12" aria-hidden="true" />
        </div>
        <div className="space-y-2 max-w-sm">
          <h1 className="text-heading font-bold text-zinc-50">
            This link is incomplete
          </h1>
          <p className="text-body text-zinc-400">
            The decryption key is missing from this URL. Scan the full QR code
            again.
          </p>
        </div>
      </Card>
    );
  }

  if (state === "missing" || state === "error") {
    return (
      <ErrorState
        title={state === "missing" ? "Capsule not found" : "Could not open capsule"}
        message={
          state === "missing"
            ? "This capsule link may be wrong or no longer exists."
            : errorMsg || "Something went wrong while loading this capsule."
        }
        onRetry={onRetry}
      />
    );
  }

  if (state === "burned") {
    return (
      <Card variant="rose" className="text-center py-10 px-6 flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-500">
          <Flame className="w-12 h-12" aria-hidden="true" />
        </div>
        <div className="space-y-2 max-w-sm">
          <h1 className="text-heading font-bold text-zinc-50">
            Message burned
          </h1>
          <p className="text-body text-zinc-400">
            This message has already been read.
          </p>
        </div>
        <Link
          href="/create"
          className={getButtonClasses({ variant: "secondary", size: "md" })}
        >
          Lock a new message
        </Link>
      </Card>
    );
  }

  if (state === "once_ready") {
    return (
      <Card variant="rose" className="text-center py-10 px-6 flex flex-col items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-500">
          <Flame className="w-12 h-12" aria-hidden="true" />
        </div>
        <div className="space-y-2 max-w-sm">
          <h1 className="text-heading font-bold text-zinc-50">
            Ready to reveal
          </h1>
          <p className="text-body text-zinc-400">
            This message can be read once.
          </p>
        </div>
        <Button
          variant="danger"
          size="lg"
          loading={revealing}
          onClick={onRevealOnce}
          iconLeft={<Flame aria-hidden="true" />}
        >
          Reveal once
        </Button>
      </Card>
    );
  }

  if (state === "open" && plaintext !== null) {
    return (
      <div className="space-y-6">
        <Card variant="emerald" className="space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Badge variant="emerald" icon={<CheckCircle2 aria-hidden="true" />}>
              Unlocked
            </Badge>
            {livePresence && (
              <span className="text-label text-zinc-400">
                Keep this tab open to stay unlocked
              </span>
            )}
          </div>

          <p
            dir="auto"
            className="text-title sm:text-heading font-semibold text-zinc-50 leading-relaxed whitespace-pre-wrap break-words"
          >
            {plaintext}
          </p>
        </Card>

        <Link
          href={bridgeHref}
          className={getButtonClasses({ variant: "primary", size: "lg" })}
        >
          <Network className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>See how you&apos;re connected</span>
        </Link>
      </div>
    );
  }

  // Locked states: relocked / locked-crowd / locked-time
  const needed = Math.max(1, target - scans);

  if (relockedNotice && requireCrowd && !crowdSatisfied) {
    return (
      <Card variant="amber" className="text-center py-8 px-6 space-y-5">
        <div className="w-16 h-16 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-500 mx-auto">
          <Lock className="w-12 h-12" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="text-heading font-bold text-zinc-50">
            Re-locked
          </h1>
          <p className="text-body text-zinc-300">
            Someone left — waiting for {needed} more{" "}
            {needed === 1 ? "person" : "people"}
          </p>
        </div>
        <p className="text-display font-bold tabular-nums text-zinc-50">
          {scans} of {target}
        </p>
      </Card>
    );
  }

  if (requireCrowd && !crowdSatisfied) {
    return (
      <Card className="text-center py-8 px-6 space-y-5">
        <CrowdProgressRing scans={scans} target={target} />

        <div className="space-y-2">
          <p className="text-display font-bold tabular-nums text-zinc-50">
            {scans} of {target}
          </p>
          <p className="text-body text-zinc-400">
            {livePresence
              ? "If someone leaves, it locks again."
              : `Waiting for ${needed} more ${needed === 1 ? "person" : "people"} to scan.`}
          </p>
        </div>

        {requireTime && !timeSatisfied && (
          <div className="pt-3 border-t border-zinc-800 flex items-center justify-center gap-2 text-label text-amber-500 font-medium tabular-nums">
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Also waiting for timer: {countdown}</span>
          </div>
        )}
      </Card>
    );
  }

  // Locked by time
  return (
    <Card variant="amber" className="text-center py-10 px-6 flex flex-col items-center gap-5">
      <div className="w-16 h-16 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-500">
        <Clock className="w-12 h-12" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <p className="text-display sm:text-hero font-bold tabular-nums text-amber-500">
          {countdown}
        </p>
        <p className="text-body text-zinc-400">
          Unlocks automatically when the countdown reaches zero.
        </p>
      </div>
    </Card>
  );
}
