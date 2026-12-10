"use client";

import React from "react";

export interface TextInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput({ hasError = false, className = "", ...props }, ref) {
    return (
      <input
        ref={ref}
        aria-invalid={hasError || undefined}
        className={[
          "w-full min-h-12 px-4 py-3 rounded-md bg-zinc-950 border text-body text-zinc-50 placeholder:text-zinc-500",
          "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          hasError
            ? "border-rose-500 focus-visible:border-rose-500"
            : "border-zinc-800 focus-visible:border-knot-emerald",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      />
    );
  }
);
