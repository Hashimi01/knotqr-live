"use client";

import React from "react";
import { Check } from "lucide-react";

export interface ToggleCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children?: React.ReactNode;
  accent?: "emerald" | "rose" | "amber";
}

export function ToggleCard({
  icon,
  title,
  description,
  checked,
  onChange,
  children,
  accent = "emerald",
}: ToggleCardProps) {
  const activeBorder =
    accent === "rose"
      ? "border-rose-500/70"
      : accent === "amber"
      ? "border-amber-500/70"
      : "border-knot-emerald";

  const activeIconBg =
    accent === "rose"
      ? "bg-rose-500/15 text-rose-500"
      : accent === "amber"
      ? "bg-amber-500/15 text-amber-500"
      : "bg-knot-emerald/15 text-knot-emerald";

  const activeCheckBg =
    accent === "rose"
      ? "bg-rose-500 border-rose-500 text-zinc-950"
      : accent === "amber"
      ? "bg-amber-500 border-amber-500 text-zinc-950"
      : "bg-knot-emerald border-knot-emerald text-zinc-950";

  return (
    <div
      className={[
        "rounded-lg border bg-zinc-900 transition-colors",
        checked ? activeBorder : "border-zinc-800 hover:border-zinc-700",
      ].join(" ")}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={[
          "w-full min-h-14 p-4 flex items-center gap-3.5 text-left rounded-lg cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60",
        ].join(" ")}
      >
        <span
          className={[
            "w-10 h-10 rounded-md flex items-center justify-center shrink-0 [&>svg]:w-6 [&>svg]:h-6",
            checked ? activeIconBg : "bg-zinc-800 text-zinc-400",
          ].join(" ")}
        >
          {icon}
        </span>

        <span className="flex-1 min-w-0">
          <span className="block text-body font-medium text-zinc-50 leading-snug">
            {title}
          </span>
          <span className="block text-label text-zinc-400 truncate mt-0.5">
            {description}
          </span>
        </span>

        <span
          aria-hidden="true"
          className={[
            "w-6 h-6 rounded-sm border flex items-center justify-center shrink-0 transition-colors",
            checked
              ? activeCheckBg
              : "bg-zinc-950 border-zinc-700 text-transparent",
          ].join(" ")}
        >
          <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
        </span>
      </button>

      {checked && children && (
        <div className="px-4 pb-4 pt-3 border-t border-zinc-800">{children}</div>
      )}
    </div>
  );
}
