"use client";

import React, { useState } from "react";
import { Check, Copy, QrCode, Share2 } from "lucide-react";
import { QrCard } from "@/components/QrCard";
import { Button, Card } from "@/components/ui";

export interface PersonalQrCardProps {
  url: string;
  displayName: string;
  onToast: (msg: string) => void;
}

export function PersonalQrCard({
  url,
  displayName,
  onToast,
}: PersonalQrCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      onToast("Link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleShare = async () => {
    if (!url) return;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${displayName} on KnotQR`,
          text: "Scan to see how many degrees connect us.",
          url,
        });
        return;
      } catch {
        // Fallback to copy on cancel/unsupported
      }
    }
    await handleCopy();
  };

  return (
    <Card className="flex flex-col items-center text-center space-y-5">
      <div className="flex items-center gap-2.5">
        <QrCode className="w-6 h-6 text-knot-emerald" aria-hidden="true" />
        <h2 className="text-title font-semibold text-zinc-50">
          Your personal QR
        </h2>
      </div>

      <p className="text-body text-zinc-400 max-w-sm">
        Let someone scan this to connect and see how many degrees link you.
      </p>

      <QrCard value={url} size={220} alt={`Personal QR code for ${displayName}`} />

      <div className="w-full flex flex-wrap items-center justify-center gap-3">
        <Button
          variant="primary"
          size="md"
          onClick={handleShare}
          iconLeft={<Share2 aria-hidden="true" />}
        >
          Share
        </Button>

        <Button
          variant="secondary"
          size="md"
          onClick={handleCopy}
          iconLeft={
            copied ? (
              <Check className="text-knot-emerald" aria-hidden="true" />
            ) : (
              <Copy aria-hidden="true" />
            )
          }
        >
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
    </Card>
  );
}
