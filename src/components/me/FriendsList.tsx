import React from "react";
import { Users } from "lucide-react";
import Link from "next/link";
import { Avatar, Card, EmptyState, Skeleton, getButtonClasses } from "@/components/ui";
import { countryToFlag } from "@/lib/utils";
import type { Friend } from "@/hooks/useDashboard";

export function FriendsList({ friends }: { friends: Friend[] | null }) {
  if (!friends) {
    return (
      <Card className="space-y-3" aria-busy="true">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
      </Card>
    );
  }
  if (friends.length === 0) {
    return (
      <EmptyState
        icon={<Users className="w-8 h-8" aria-hidden />}
        title="No friends yet"
        description="Scan someone's code, or let them scan yours."
        action={<Link href="/globe-demo" className={getButtonClasses({ variant: "secondary", size: "md" })}>Try the 3D globe demo</Link>}
      />
    );
  }
  return (
    <Card className="p-0 divide-y divide-zinc-800">
      {friends.map((f, i) => (
        <div key={f.code} className="flex items-center gap-3 px-4 py-3 animate-node-pop" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
          <Avatar name={f.display_name} avatarUrl={f.avatar_url} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-body font-medium truncate" dir="auto">{f.display_name}</p>
            <p className="text-label text-zinc-400 truncate">{[f.city, f.country].filter(Boolean).join(", ")}</p>
          </div>
          <span className="text-title" aria-hidden>{countryToFlag(f.country)}</span>
        </div>
      ))}
    </Card>
  );
}
