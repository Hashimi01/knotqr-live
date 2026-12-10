"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconLeft?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-knot-emerald text-zinc-950 font-semibold hover:bg-knot-emerald/90 border border-knot-emerald",
  secondary:
    "bg-zinc-800 text-zinc-50 font-medium hover:bg-zinc-800/80 border border-zinc-700",
  ghost:
    "bg-transparent text-zinc-400 font-medium hover:text-zinc-50 hover:bg-zinc-800/60 border border-transparent",
  danger:
    "bg-rose-500 text-zinc-950 font-semibold hover:bg-rose-500/90 border border-rose-500",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "h-12 px-4 text-body rounded-md",
  lg: "h-14 w-full px-6 text-body rounded-lg",
};

export function getButtonClasses({
  variant = "primary",
  size = "md",
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  return [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap transition-transform duration-150 cursor-pointer",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950",
    "active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading = false,
      iconLeft,
      disabled,
      className = "",
      type = "button",
      children,
      ...props
    },
    ref
  ) {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={getButtonClasses({ variant, size, className })}
        {...props}
      >
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
        ) : iconLeft ? (
          <span className="inline-flex shrink-0 items-center justify-center [&>svg]:w-5 [&>svg]:h-5">
            {iconLeft}
          </span>
        ) : null}
        {children}
      </button>
    );
  }
);
