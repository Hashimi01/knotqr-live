"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Globe2, Users } from "lucide-react";
import { Card, EmptyState, Skeleton, getButtonClasses } from "@/components/ui";
import { COUNTRIES, countryToFlag } from "@/lib/utils";
import { loadWorld, placeOf, type Country } from "@/lib/globe";
import type { UserProfile } from "./ProfileHeader";

const CountriesGlobe = dynamic(() => import("@/components/globe/CountriesGlobe"), {
  ssr: false,
  loading: () => <Skeleton className="w-full max-w-[380px] aspect-square mx-auto rounded-full" />,
});

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export interface CountryCount {
  country: string;
  n: number;
}

export interface CountriesSectionProps {
  profile: UserProfile;
  countries: CountryCount[];
}

const nameOf = (code: string) => COUNTRIES.find((c) => c.code === code)?.name ?? code;

export function CountriesSection({ profile, countries }: CountriesSectionProps) {
  const [world, setWorld] = useState<Country[] | null>(null);
  const [webgl, setWebgl] = useState(false);

  useEffect(() => {
    if (countries.length === 0) return;
    setWebgl(hasWebGL());
    loadWorld().then(setWorld, () => setWorld(null));
  }, [countries.length]);

  const sorted = useMemo(() => [...countries].sort((a, b) => b.n - a.n), [countries]);
  const total = useMemo(() => countries.reduce((s, c) => s + c.n, 0), [countries]);
  const max = sorted[0]?.n ?? 1;

  const home = useMemo(() => (world ? placeOf(world, profile.country, profile.city) : null), [world, profile.country, profile.city]);
  const targets = useMemo(
    () => (world ? sorted.map((c) => ({ code: c.country, at: placeOf(world, c.country) })) : []),
    [world, sorted]
  );

  if (countries.length === 0) {
    return (
      <EmptyState
        icon={<Users aria-hidden="true" />}
        title="No connections yet"
        description="Share your QR or scan someone else's to map your countries."
        action={<Link href="/globe-demo" className={getButtonClasses({ variant: "secondary", size: "md" })}>Try the 3D globe demo</Link>}
      />
    );
  }

  return (
    <Card className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <Globe2 className="w-6 h-6 text-knot-emerald" aria-hidden="true" />
          <h2 className="text-title font-semibold text-zinc-50">Your world</h2>
        </div>
        <p className="text-body text-zinc-400">
          Friends in <span className="text-zinc-50 font-semibold tabular-nums">{countries.length}</span>{" "}
          {countries.length === 1 ? "country" : "countries"} ·{" "}
          <span className="text-zinc-50 font-semibold tabular-nums">{total}</span> {total === 1 ? "person" : "people"}
        </p>
      </div>

      {webgl && world && home && (
        <div className="space-y-2">
          <CountriesGlobe world={world} home={home} homeCountry={profile.country} targets={targets} />
          <p className="text-label text-zinc-500 text-center">Drag to turn · scroll or pinch to zoom</p>
        </div>
      )}

      <ul className="space-y-3" aria-label="Friends by country">
        {sorted.map((c, i) => (
          <li key={c.country} className="space-y-1.5 animate-node-pop" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
            <div className="flex items-center gap-3 text-body">
              <span className="text-title leading-none" aria-hidden="true">{countryToFlag(c.country)}</span>
              <span className="flex-1 min-w-0 truncate text-zinc-50">{nameOf(c.country)}</span>
              <span className="text-label font-semibold text-knot-emerald tabular-nums">
                {c.n} {c.n === 1 ? "friend" : "friends"}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden" aria-hidden="true">
              <div className="h-full rounded-full bg-knot-emerald/80" style={{ width: `${Math.max(8, (c.n / max) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
