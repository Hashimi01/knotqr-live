"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { Avatar, Button, Card, ChipButton, Skeleton } from "@/components/ui";
import dynamic from "next/dynamic";
import { GlobeSvg } from "./GlobeSvg";

const GlobeGL = dynamic(() => import("./GlobeGL"), {
  ssr: false,
  loading: () => <Skeleton className="w-full max-w-[420px] aspect-square mx-auto rounded-full" />,
});

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
import { countryName, loadWorld, placeOf, type Country } from "@/lib/globe";
import { countryToFlag } from "@/lib/utils";
import type { ChainNode } from "@/components/ChainDisplay";

export interface ConnectionGlobeProps {
  degrees: number | null;
  chain: ChainNode[] | null;
  /** Demo network: describe hops between two other people, not "you". */
  demo?: boolean;
}

function relation(i: number, last: number, country: string, demo = false) {
  if (demo) return i === 0 ? `Start · ${country}` : i === last ? `Destination · ${country}` : `Friend of the previous person · ${country}`;
  if (i === 0) return "You";
  if (i === last) return `The person you scanned · ${country}`;
  if (i === 1) return `Your friend in ${country}`;
  if (i === 2) return `A friend of your friend in ${country}`;
  return `Next link in ${country}`;
}

export function ConnectionGlobe({ degrees, chain, demo = false }: ConnectionGlobeProps) {
  const [world, setWorld] = useState<Country[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webgl, setWebgl] = useState(false);
  const nodes = useMemo(() => chain ?? [], [chain]);
  const last = nodes.length - 1;

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setWebgl(hasWebGL());
    loadWorld().then(setWorld, () => setFailed(true));
  }, []);

  const countryCodes = useMemo(() => nodes.map((n) => n.country), [nodes]);
  const names = useMemo(() => nodes.map((n) => n.name), [nodes]);
  const stopPlaying = useCallback(() => setPlaying(false), []);
  const places = useMemo(() => (world ? nodes.map((n) => placeOf(world, n.country, n.city)) : []), [world, nodes]);

  // Plays the journey once, one hop every 1.6s; any manual action stops it.
  useEffect(() => {
    if (!world || !playing) return;
    if (step >= last) { setPlaying(false); return; }
    const t = setTimeout(() => setStep((s) => s + 1), step === 0 ? 900 : 1600);
    return () => clearTimeout(t);
  }, [world, playing, step, last]);

  if (nodes.length === 0) return null;
  const go = (i: number) => { setPlaying(false); setStep(Math.max(0, Math.min(last, i))); };
  const node = nodes[step];
  const cName = (code: string) => (world ? countryName(world, code) : code);

  return (
    <Card className="space-y-5">
      <div className="text-center space-y-1">
        <p className="text-display font-bold tabular-nums text-knot-emerald">
          {degrees === null ? "Not connected yet" : degrees === 1 ? "1 degree" : `${degrees} degrees`}
        </p>
        <p className="text-body text-zinc-400">{degrees === null ? "You are now linked. Scan more people to grow your map." : demo ? "between these two people" : "between you and this person"}</p>
      </div>

      {failed ? (
        <p className="text-body text-zinc-400 text-center">The map could not load. Your chain is below.</p>
      ) : !world ? (
        <Skeleton className="w-full max-w-[420px] aspect-square mx-auto rounded-full" />
      ) : webgl ? (
        <GlobeGL world={world} places={places} countries={countryCodes} step={step} labels={names} onUserDrag={stopPlaying} />
      ) : (
        <GlobeSvg world={world} places={places} countries={countryCodes} step={step}
          labels={names} reducedMotion={reducedMotion} onUserDrag={stopPlaying} />
      )}

      <div key={step} className="flex items-center gap-3 animate-node-pop" aria-live="polite">
        <Avatar name={node.name} avatarUrl={node.avatar_url} size="lg" highlighted={step === 0 || step === last} />
        <div className="min-w-0">
          <p className="text-label text-zinc-400">Step {step + 1} of {nodes.length}</p>
          <p className="text-title font-semibold truncate" dir="auto">{node.name}</p>
          <p className="text-body text-zinc-400 truncate">
            {countryToFlag(node.country)} {relation(step, last, cName(node.country), demo)}{node.city ? ` · ${node.city}` : ""}
          </p>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" aria-label="Chain steps">
        {nodes.map((n, i) => (
          <ChipButton key={i} selected={i === step} onClick={() => go(i)} aria-label={`Step ${i + 1}: ${n.name}`}>
            <span className="tabular-nums">{i + 1}</span>
            <span aria-hidden>{countryToFlag(n.country)}</span>
          </ChipButton>
        ))}
      </div>

      <div className="grid grid-cols-[auto_1fr] gap-2">
        <Button variant="secondary" size="md" aria-label="Previous step" disabled={step === 0} onClick={() => go(step - 1)}
          iconLeft={<ChevronLeft className="w-5 h-5" aria-hidden />}>Back</Button>
        {step < last ? (
          <Button variant="primary" size="md" onClick={() => go(step + 1)} iconLeft={<ChevronRight className="w-5 h-5" aria-hidden />}>
            Next: {cName(nodes[step + 1].country)}
          </Button>
        ) : (
          <Button variant="primary" size="md" onClick={() => { setStep(0); setPlaying(true); }} iconLeft={<Play className="w-5 h-5" aria-hidden />}>
            Replay the journey
          </Button>
        )}
      </div>
    </Card>
  );
}
