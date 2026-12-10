"use client";

import React, { useState } from "react";

export type AvatarSize = "sm" | "md" | "lg" | "xl";

export interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: AvatarSize;
  highlighted?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "w-8 h-8 text-label",
  md: "w-11 h-11 text-label",
  lg: "w-14 h-14 text-title",
  xl: "w-24 h-24 text-heading",
};

function getInitials(name: string): string {
  // Letters only (any script), so "Kenji (Demo)" gives "KD", not "K(".
  const parts = name.trim().split(/\s+/).map((p) => p.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({
  name,
  avatarUrl,
  size = "md",
  highlighted = false,
  className = "",
}: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(avatarUrl) && !imgFailed;

  return (
    <div
      className={[
        "rounded-full bg-zinc-800 border flex items-center justify-center overflow-hidden shrink-0 select-none font-semibold text-zinc-50",
        highlighted ? "border-knot-emerald border-2" : "border-zinc-700",
        SIZE_CLASSES[size],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {showImage ? (
        // Plain <img> with referrerPolicy="no-referrer" avoids Google CDN 403s cleanly
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl!}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
}
