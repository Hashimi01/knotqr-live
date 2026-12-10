"use client";

import React from "react";
import { Minus, Plus } from "lucide-react";

export interface StepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  label?: string;
}

export function Stepper({
  value,
  onChange,
  min = 2,
  max = 500,
  label = "Crowd size",
}: StepperProps) {
  const clamp = (n: number) => Math.max(min, Math.min(max, n));

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = parseInt(e.target.value, 10);
    if (Number.isNaN(raw)) return;
    onChange(clamp(raw));
  };

  return (
    <div className="inline-flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-md p-1">
      <button
        type="button"
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        aria-label={`Decrease ${label.toLowerCase()}`}
        className="w-12 h-12 rounded-sm flex items-center justify-center bg-zinc-900 text-zinc-50 hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60 cursor-pointer"
      >
        <Minus className="w-5 h-5" aria-hidden="true" />
      </button>

      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={handleInput}
        onBlur={() => onChange(clamp(value))}
        aria-label={label}
        className="w-20 h-12 bg-transparent text-center text-title font-bold text-zinc-50 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60 rounded-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />

      <button
        type="button"
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        aria-label={`Increase ${label.toLowerCase()}`}
        className="w-12 h-12 rounded-sm flex items-center justify-center bg-zinc-900 text-zinc-50 hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60 cursor-pointer"
      >
        <Plus className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  );
}
