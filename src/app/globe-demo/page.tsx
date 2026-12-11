"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { ConnectionGlobe } from "@/components/globe/ConnectionGlobe";
import type { ChainNode } from "@/components/ChainDisplay";
import { Badge, ErrorState, Skeleton, getButtonClasses } from "@/components/ui";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

// Seeded demo network: Nouadhibou → … → Buenos Aires. Read-only, writes nothing.
const FROM = "demo101";
const TO = "demo133";

interface DemoResult {
  status: string;
  degrees?: number;
  chain?: ChainNode[];
}

export default function GlobeDemoPage() {
  const [result, setResult] = useState<DemoResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setResult(null);
    if (!isSupabaseConfigured) {
      setError("The demo is not available right now.");
      return;
    }
    const { data, error: rpcError } = await getSupabase().rpc("demo_chain", { p_from: FROM, p_to: TO });
    const res = data as DemoResult | null;
    if (rpcError || !res || res.status !== "ok" || !res.chain?.length) {
      setError("The demo network could not be loaded. Please try again.");
      return;
    }
    setResult(res);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-10 space-y-6">
        <div className="text-center space-y-2">
          <Badge variant="amber">Demo network · real shortest-path search in Postgres</Badge>
          <h1 className="text-heading font-bold">How far apart are two strangers?</h1>
          <p className="text-body text-zinc-400">
            Each hop is a friendship. KnotQR finds the shortest chain, up to 6 hops.
          </p>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !result ? (
          <div className="space-y-3" aria-busy="true">
            <p className="text-body text-zinc-400 text-center">Searching the network…</p>
            <Skeleton className="w-full max-w-[420px] aspect-square mx-auto rounded-full" />
          </div>
        ) : (
          <ConnectionGlobe degrees={result.degrees ?? null} chain={result.chain ?? null} demo />
        )}

        <div className="flex flex-col gap-3">
          <Link href="/me" className={getButtonClasses({ variant: "primary", size: "lg" })}>
            Get my personal QR
          </Link>
          <p className="text-label text-zinc-400 text-center">
            With your own QR, the chain starts from you when you scan someone.
          </p>
        </div>
      </main>
    </div>
  );
}
