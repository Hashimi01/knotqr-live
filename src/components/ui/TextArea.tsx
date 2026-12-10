"use client";

import React, { useEffect, useRef } from "react";

export interface TextAreaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
  autoGrow?: boolean;
}

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea(
    {
      hasError = false,
      autoGrow = true,
      dir = "auto",
      rows = 4,
      className = "",
      value,
      onChange,
      ...props
    },
    ref
  ) {
    const innerRef = useRef<HTMLTextAreaElement | null>(null);

    const assignRef = (el: HTMLTextAreaElement | null) => {
      innerRef.current = el;
      if (typeof ref === "function") {
        ref(el);
      } else if (ref) {
        ref.current = el;
      }
    };

    const resize = () => {
      const el = innerRef.current;
      if (!el || !autoGrow) return;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };

    useEffect(() => {
      resize();
    }, [value, autoGrow]);

    return (
      <textarea
        ref={assignRef}
        dir={dir}
        rows={rows}
        value={value}
        onChange={(e) => {
          onChange?.(e);
          resize();
        }}
        aria-invalid={hasError || undefined}
        className={[
          "w-full min-h-[120px] px-4 py-3 rounded-md bg-zinc-950 border text-body text-zinc-50 placeholder:text-zinc-500 resize-none overflow-hidden",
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
