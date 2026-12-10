"use client";

import React from "react";
import { ArrowRight, Users } from "lucide-react";
import { Avatar, Card } from "@/components/ui";
import { countryToFlag } from "@/lib/utils";

export interface ChainNode {
  name: string;
  country: string;
  city?: string | null;
  avatar_url?: string | null;
}

export interface ChainDisplayProps {
  degrees: number | null;
  chain: ChainNode[] | null;
}

export function ChainDisplay({ degrees, chain }: ChainDisplayProps) {
  if (degrees === null || !chain || chain.length === 0) {
    return (
      <Card className="text-center space-y-2">
        <Users
          className="w-6 h-6 text-knot-emerald mx-auto"
          aria-hidden="true"
        />
        <p className="text-title font-semibold text-zinc-50">
          First connection
        </p>
        <p className="text-body text-zinc-400">
          You just created a direct link between the two of you.
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <ol
        aria-label="People in this connection chain"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {chain.map((node, idx) => {
          const isYou = idx === 0;
          const isTarget = idx === chain.length - 1;
          return (
            <li
              key={`${node.name}-${idx}`}
              className="flex items-center gap-2 shrink-0"
            >
              <div
                className={[
                  "flex items-center gap-2.5 px-3 py-2 rounded-md border",
                  isYou || isTarget
                    ? "bg-zinc-950 border-knot-emerald/40"
                    : "bg-zinc-950 border-zinc-800",
                ].join(" ")}
              >
                <Avatar
                  name={node.name}
                  avatarUrl={node.avatar_url}
                  size="sm"
                  highlighted={isYou || isTarget}
                />
                <div className="min-w-0">
                  <p className="text-body font-medium text-zinc-50 whitespace-nowrap">
                    {isYou ? "You" : node.name}
                  </p>
                  <p className="text-label text-zinc-400 whitespace-nowrap">
                    <span aria-hidden="true">
                      {countryToFlag(node.country)}
                    </span>{" "}
                    {node.city || node.country}
                  </p>
                </div>
              </div>

              {idx < chain.length - 1 && (
                <ArrowRight
                  className="w-5 h-5 text-zinc-400 shrink-0"
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
