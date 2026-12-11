"use client";

import React, { useState } from "react";
import { Check, CheckCircle2, Copy, MonitorPlay, Plus } from "lucide-react";
import { QrCard } from "@/components/QrCard";
import { Badge, Button, Card, getButtonClasses } from "@/components/ui";

export interface CapsuleResultCardProps {
  url: string;
  stageUrl: string;
  onReset: () => void;
  onCopied: () => void;
  conditions: string[];
  steps: string[];
}

export function CapsuleResultCard({
  url,
  stageUrl,
  onReset,
  onCopied,
  conditions,
  steps,
}: CapsuleResultCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      onCopied();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in non-secure context; user can copy manually
    }
  };

  return (
    <Card className="flex flex-col items-center text-center space-y-6">
      <Badge variant="emerald" icon={<CheckCircle2 aria-hidden="true" />}>
        Capsule locked
      </Badge>

      {conditions.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {conditions.map((c) => <Badge key={c} variant="amber">{c}</Badge>)}
        </div>
      )}

      <p className="text-title font-semibold">Your capsule is ready. Show this QR on a screen or share the link.</p>

      <QrCard value={url} size={280} alt="Capsule QR code" />

      <ol className="w-full text-left space-y-2">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-3 items-start text-body text-zinc-300">
            <span className="w-7 h-7 shrink-0 rounded-full bg-knot-emerald/15 text-knot-emerald inline-flex items-center justify-center text-label font-bold">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      <div className="w-full space-y-2 text-left">
        <p className="text-label text-zinc-400">Shareable link</p>
        <div className="flex items-stretch gap-2">
          <div className="flex-1 min-w-0 min-h-12 px-3.5 py-3 rounded-md bg-zinc-950 border border-zinc-800 flex items-center">
            <span className="text-label text-zinc-300 font-mono truncate">
              {url}
            </span>
          </div>
          <Button
            variant="secondary"
            size="md"
            onClick={handleCopy}
            aria-label={copied ? "Link copied" : "Copy link"}
            iconLeft={
              copied ? (
                <Check className="text-knot-emerald" aria-hidden="true" />
              ) : (
                <Copy aria-hidden="true" />
              )
            }
          >
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>

      <div className="w-full space-y-3 pt-1">
        <a
          href={stageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={getButtonClasses({ variant: "primary", size: "lg" })}
        >
          <MonitorPlay className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Open on a projector</span>
        </a>

        <p className="text-label text-zinc-400">Big QR and live counter for the whole room. The counter starts when the first phone scans.</p>
        <Button
          variant="ghost"
          size="md"
          onClick={onReset}
          className="w-full"
          iconLeft={<Plus aria-hidden="true" />}
        >
          Create another
        </Button>
      </div>
    </Card>
  );
}
