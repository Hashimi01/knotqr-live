import React from "react";

export type BadgeVariant = "default" | "emerald" | "amber" | "rose";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-zinc-800 text-zinc-200 border-zinc-700",
  emerald: "bg-knot-emerald/15 text-knot-emerald border-knot-emerald/30",
  amber: "bg-amber-500/15 text-amber-500 border-amber-500/30",
  rose: "bg-rose-500/15 text-rose-500 border-rose-500/30",
};

export function Badge({
  variant = "default",
  icon,
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-label font-medium whitespace-nowrap",
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {icon && (
        <span className="inline-flex shrink-0 [&>svg]:w-4 [&>svg]:h-4">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}
