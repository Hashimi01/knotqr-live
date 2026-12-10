"use client";

import React, { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { CapsuleStates } from "@/components/capsule/CapsuleStates";
import { StageView } from "@/components/capsule/StageView";
import { Card, Skeleton } from "@/components/ui";
import { useCapsule } from "@/hooks/useCapsule";

function CapsulePageContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = params.id;
  const isShowMode = searchParams.get("show") === "1";
  const viaCode = searchParams.get("via");

  const capsule = useCapsule(id, isShowMode);
  const bridgeHref = viaCode ? `/me?via=${encodeURIComponent(viaCode)}` : "/me";

  if (isShowMode) {
    return (
      <StageView
        state={capsule.state}
        requireCrowd={capsule.requireCrowd}
        requireTime={capsule.requireTime}
        scans={capsule.scans}
        target={capsule.target}
        countdown={capsule.countdown}
        crowdSatisfied={capsule.crowdSatisfied}
        timeSatisfied={capsule.timeSatisfied}
        plaintext={capsule.plaintext}
        scanUrlForQr={capsule.scanUrlForQr}
        errorMsg={capsule.errorMsg}
      />
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-8 sm:py-12">
        <CapsuleStates
          state={capsule.state}
          requireCrowd={capsule.requireCrowd}
          requireTime={capsule.requireTime}
          livePresence={capsule.livePresence}
          scans={capsule.scans}
          target={capsule.target}
          countdown={capsule.countdown}
          crowdSatisfied={capsule.crowdSatisfied}
          timeSatisfied={capsule.timeSatisfied}
          plaintext={capsule.plaintext}
          errorMsg={capsule.errorMsg}
          revealing={capsule.revealing}
          relockedNotice={capsule.relockedNotice}
          bridgeHref={bridgeHref}
          onRevealOnce={capsule.revealOnce}
          onRetry={capsule.retry}
        />
      </main>
    </div>
  );
}

export default function CapsulePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
          <Navbar />
          <main className="flex-1 w-full max-w-xl mx-auto px-4 py-8 sm:py-12">
            <Card className="space-y-5 py-8">
              <Skeleton className="w-16 h-16 rounded-full mx-auto" />
              <Skeleton className="h-8 w-48 mx-auto" />
              <Skeleton className="h-5 w-64 mx-auto" />
            </Card>
          </main>
        </div>
      }
    >
      <CapsulePageContent />
    </Suspense>
  );
}
