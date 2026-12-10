import React from "react";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export function Skeleton({ className = "h-4 w-full", ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-md bg-zinc-800 ${className}`}
      {...props}
    />
  );
}
