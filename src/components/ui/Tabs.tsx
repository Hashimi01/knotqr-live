"use client";

import React from "react";

export interface TabsProps<T extends string> {
  tabs: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}

/** Segmented tabs: one row, full width, 48px tall, keyboard friendly. */
export function Tabs<T extends string>({ tabs, value, onChange, label }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className="grid gap-1 p-1 rounded-lg bg-zinc-900 border border-zinc-800"
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
      {tabs.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={`h-12 rounded-md text-body font-medium transition-colors focus-visible:outline-2 focus-visible:outline-knot-emerald ${
              active ? "bg-zinc-800 text-zinc-50" : "text-zinc-400 hover:text-zinc-50"
            }`}
          >
            {t.label}
            {typeof t.count === "number" && <span className="ms-1.5 text-label text-zinc-400 tabular-nums">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
