import React from "react";

export type CardVariant = "default" | "subtle" | "emerald" | "amber" | "rose";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: "bg-zinc-900 border-zinc-800",
  subtle: "bg-zinc-950 border-zinc-800",
  emerald: "bg-zinc-900 border-knot-emerald/40",
  amber: "bg-zinc-900 border-amber-500/40",
  rose: "bg-zinc-900 border-rose-500/40",
};

export function Card({
  variant = "default",
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={[
        "rounded-lg border p-5 sm:p-6",
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}
