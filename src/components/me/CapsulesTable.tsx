"use client";

import React, { useEffect, useState } from "react";
import { Clock, Copy, Flame, Mail, Radio, Users } from "lucide-react";
import { Badge, Button, Card, EmptyState, Skeleton, getButtonClasses } from "@/components/ui";
import { loadCapsuleLinks, type SavedCapsule } from "@/lib/myCapsules";
import type { MyCapsule } from "@/hooks/useDashboard";

function status(c: MyCapsule, now: number): { text: string; variant: "emerald" | "amber" | "rose" | "default" } {
  if (c.burned) return { text: "Burned", variant: "rose" };
  if (c.opened) return { text: "Open", variant: "emerald" };
  if (c.require_time && c.unlock_at && new Date(c.unlock_at).getTime() > now) {
    const mins = Math.ceil((new Date(c.unlock_at).getTime() - now) / 60000);
    return { text: mins >= 60 ? `Opens in ${Math.floor(mins / 60)}h ${mins % 60}m` : `Opens in ${mins}m`, variant: "amber" };
  }
  if (c.require_crowd) return { text: `${c.scans} of ${c.target} scanned`, variant: "amber" };
  if (c.require_once) return { text: "Waiting to be read", variant: "default" };
  return { text: "Locked", variant: "default" };
}

const dateFmt = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

export function CapsulesTable({ capsules, onCopy }: { capsules: MyCapsule[] | null; onCopy: (url: string) => void }) {
  const [links, setLinks] = useState<Record<string, SavedCapsule>>({});
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setLinks(loadCapsuleLinks());
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  if (!capsules) {
    return <Card className="space-y-3" aria-busy="true">{[0, 1].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</Card>;
  }
  if (capsules.length === 0) {
    return (
      <EmptyState
        icon={<Mail className="w-8 h-8" aria-hidden />}
        title="No messages yet"
        description="Messages you create while signed in appear here."
        action={<a href="/create" className={getButtonClasses({ variant: "primary", size: "md" })}>Create a message</a>}
      />
    );
  }

  return (
    <Card className="p-0 divide-y divide-zinc-800">
      {capsules.map((c) => {
        const s = status(c, now);
        const link = links[c.id];
        return (
          <div key={c.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2 text-zinc-400">
                {c.require_crowd && <Users className="w-4 h-4" aria-label="Crowd" />}
                {c.require_time && <Clock className="w-4 h-4" aria-label="Time" />}
                {c.require_once && <Flame className="w-4 h-4" aria-label="Read once" />}
                {c.live_presence && <Radio className="w-4 h-4" aria-label="Live presence" />}
                <span className="text-label tabular-nums">{dateFmt.format(new Date(c.created_at))}</span>
              </div>
              <Badge variant={s.variant}>{s.text}</Badge>
            </div>
            {link && (
              <Button variant="ghost" size="md" aria-label="Copy link" iconLeft={<Copy className="w-4 h-4" aria-hidden />} onClick={() => onCopy(link.url)}>
                Copy
              </Button>
            )}
          </div>
        );
      })}
    </Card>
  );
}
