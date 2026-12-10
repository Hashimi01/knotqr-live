"use client";

import React from "react";
import { ChevronDown } from "lucide-react";
import { COUNTRIES, countryToFlag } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  flag?: string;
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options?: SelectOption[];
  hasError?: boolean;
}

const DEFAULT_COUNTRY_OPTIONS: SelectOption[] = COUNTRIES.map((c) => ({
  value: c.code,
  label: c.name,
  flag: countryToFlag(c.code),
}));

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    {
      options = DEFAULT_COUNTRY_OPTIONS,
      hasError = false,
      className = "",
      children,
      ...props
    },
    ref
  ) {
    return (
      <div className="relative">
        <select
          ref={ref}
          aria-invalid={hasError || undefined}
          className={[
            "w-full min-h-12 pl-4 pr-11 py-3 rounded-md bg-zinc-950 border text-body text-zinc-50 appearance-none cursor-pointer",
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
        >
          {children
            ? children
            : options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.flag ? `${opt.flag} ${opt.label}` : opt.label}
                </option>
              ))}
        </select>
        <ChevronDown
          className="w-5 h-5 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
      </div>
    );
  }
);
