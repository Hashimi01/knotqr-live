import React from "react";

export interface ChipButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/** Compact selectable chip (steps, filters). Still 48px tall for thumbs. */
export function ChipButton({ selected, className = "", children, ...rest }: ChipButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`shrink-0 h-12 px-3 inline-flex items-center gap-2 rounded-full border text-label font-medium transition-colors focus-visible:outline-2 focus-visible:outline-knot-emerald ${
        selected ? "border-knot-emerald bg-knot-emerald/15 text-zinc-50" : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-50"
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
