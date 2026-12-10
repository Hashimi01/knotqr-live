"use client";

import React, { useState } from "react";
import { Clock } from "lucide-react";

type ChipId = "5m" | "15m" | "1h" | "custom";

export interface TimeChipsProps {
  value: string; // ISO string
  onChange: (nextIso: string) => void;
}

const PRESETS: Array<{ id: Exclude<ChipId, "custom">; label: string; minutes: number }> = [
  { id: "5m", label: "+5 min", minutes: 5 },
  { id: "15m", label: "+15 min", minutes: 15 },
  { id: "1h", label: "+1 h", minutes: 60 },
];

function toDatetimeLocalString(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function formatOpenTimeInWords(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Choose an unlock time";

  const now = new Date();
  const todayKey = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetKey = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const dayDiff = Math.round((targetKey - todayKey) / 86_400_000);

  const timeStr = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  if (dayDiff === 0) return `Opens today at ${timeStr}`;
  if (dayDiff === 1) return `Opens tomorrow at ${timeStr}`;

  const dateStr = date.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  return `Opens ${dateStr} at ${timeStr}`;
}

export function TimeChips({ value, onChange }: TimeChipsProps) {
  const [selectedChip, setSelectedChip] = useState<ChipId>("15m");

  const selectPreset = (id: Exclude<ChipId, "custom">, minutes: number) => {
    setSelectedChip(id);
    const next = new Date(Date.now() + minutes * 60_000).toISOString();
    onChange(next);
  };

  const selectCustom = () => {
    setSelectedChip("custom");
    if (!value || Number.isNaN(new Date(value).getTime())) {
      onChange(new Date(Date.now() + 30 * 60_000).toISOString());
    }
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.value) return;
    const parsed = new Date(e.target.value);
    if (!Number.isNaN(parsed.getTime())) {
      onChange(parsed.toISOString());
    }
  };

  const minLocal = toDatetimeLocalString(new Date(Date.now() + 60_000).toISOString());

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Unlock time presets">
        {PRESETS.map((preset) => {
          const active = selectedChip === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => selectPreset(preset.id, preset.minutes)}
              className={[
                "min-h-12 px-4 rounded-md border text-body font-medium transition-colors cursor-pointer",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60 active:scale-[0.98]",
                active
                  ? "bg-amber-500/15 border-amber-500 text-amber-500"
                  : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-zinc-50",
              ].join(" ")}
            >
              {preset.label}
            </button>
          );
        })}

        <button
          type="button"
          aria-pressed={selectedChip === "custom"}
          onClick={selectCustom}
          className={[
            "min-h-12 px-4 rounded-md border text-body font-medium transition-colors cursor-pointer",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60 active:scale-[0.98]",
            selectedChip === "custom"
              ? "bg-amber-500/15 border-amber-500 text-amber-500"
              : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-zinc-50",
          ].join(" ")}
        >
          Custom…
        </button>
      </div>

      {selectedChip === "custom" && (
        <div>
          <label htmlFor="capsule-custom-time" className="sr-only">
            Custom unlock date and time
          </label>
          <input
            id="capsule-custom-time"
            type="datetime-local"
            min={minLocal}
            value={toDatetimeLocalString(value)}
            onChange={handleCustomChange}
            className="w-full min-h-12 px-4 py-3 rounded-md bg-zinc-950 border border-zinc-800 text-body text-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60 focus-visible:border-knot-emerald"
          />
        </div>
      )}

      <p className="flex items-center gap-2 text-label text-amber-500 font-medium">
        <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{formatOpenTimeInWords(value)}</span>
      </p>
    </div>
  );
}
