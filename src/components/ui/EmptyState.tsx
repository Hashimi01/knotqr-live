import React from "react";
import { Card } from "./Card";

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <Card className="text-center py-10 px-6 flex flex-col items-center gap-4">
      <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 [&>svg]:w-12 [&>svg]:h-12">
        {icon}
      </div>
      <div className="space-y-1.5 max-w-sm">
        <h2 className="text-title font-semibold text-zinc-50">{title}</h2>
        <p className="text-body text-zinc-400">{description}</p>
      </div>
      {action && <div className="pt-2">{action}</div>}
    </Card>
  );
}
