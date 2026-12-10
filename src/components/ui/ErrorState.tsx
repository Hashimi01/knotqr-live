"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "./Button";
import { Card } from "./Card";

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: React.ReactNode;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  retryLabel = "Retry",
  action,
}: ErrorStateProps) {
  return (
    <Card
      variant="rose"
      role="alert"
      className="text-center py-10 px-6 flex flex-col items-center gap-4"
    >
      <div className="w-16 h-16 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-500">
        <AlertTriangle className="w-12 h-12" aria-hidden="true" />
      </div>
      <div className="space-y-1.5 max-w-sm">
        <h1 className="text-title font-semibold text-zinc-50">{title}</h1>
        <p className="text-body text-zinc-400">{message}</p>
      </div>
      {(onRetry || action) && (
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <Button
              variant="secondary"
              onClick={onRetry}
              iconLeft={<RefreshCw aria-hidden="true" />}
            >
              {retryLabel}
            </Button>
          )}
          {action}
        </div>
      )}
    </Card>
  );
}
