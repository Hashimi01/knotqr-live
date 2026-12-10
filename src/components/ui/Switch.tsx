"use client";

import React from "react";

export interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}

export function Switch({ checked, onChange, label, description }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full min-h-12 flex items-center justify-between gap-4 py-2 text-left rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60"
    >
      <span className="min-w-0">
        <span className="block text-body font-medium text-zinc-50">{label}</span>
        {description && (
          <span className="block text-label text-zinc-400">{description}</span>
        )}
      </span>

      <span
        aria-hidden="true"
        className={[
          "w-12 h-7 rounded-full p-1 transition-colors shrink-0 flex items-center",
          checked ? "bg-knot-emerald justify-end" : "bg-zinc-800 justify-start",
        ].join(" ")}
      >
        <span className="w-5 h-5 rounded-full bg-zinc-950 block" />
      </span>
    </button>
  );
}
