"use client";

import React from "react";

export interface FieldProps {
  label: string;
  htmlFor?: string;
  helper?: string;
  error?: string;
  counter?: {
    current: number;
    max: number;
  };
  children: React.ReactNode;
  className?: string;
}

export function Field({
  label,
  htmlFor,
  helper,
  error,
  counter,
  children,
  className = "",
}: FieldProps) {
  const isOverLimit = counter ? counter.current > counter.max : false;

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={htmlFor}
          className="block text-label font-medium text-zinc-400"
        >
          {label}
        </label>
        {counter && (
          <span
            className={`text-label tabular-nums ${
              isOverLimit ? "text-rose-500 font-medium" : "text-zinc-400"
            }`}
          >
            {counter.current}/{counter.max}
          </span>
        )}
      </div>

      {children}

      {error ? (
        <p role="alert" className="text-label text-rose-500">
          {error}
        </p>
      ) : helper ? (
        <p className="text-label text-zinc-400">{helper}</p>
      ) : null}
    </div>
  );
}
