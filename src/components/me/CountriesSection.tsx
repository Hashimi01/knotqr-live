"use client";

import React from "react";
import { MapPin, Users } from "lucide-react";
import { ConnectionMap, MapNode } from "@/components/ConnectionMap";
import Link from "next/link";
import { Badge, Card, EmptyState, getButtonClasses } from "@/components/ui";
import { COUNTRIES, countryToFlag } from "@/lib/utils";
import type { UserProfile } from "./ProfileHeader";

export interface CountryCount {
  country: string;
  n: number;
}

export interface CountriesSectionProps {
  profile: UserProfile;
  countries: CountryCount[];
}

export function CountriesSection({ profile, countries }: CountriesSectionProps) {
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

  const mapNodes: MapNode[] = [
    {
      name: profile.display_name,
      country: profile.country,
      city: profile.city,
      avatar_url: profile.avatar_url,
      isSelf: true,
    },
    ...countries.map((c) => ({
      name:
        COUNTRIES.find((item) => item.code === c.country)?.name ?? c.country,
      country: c.country,
      count: c.n,
    })),
  ];

  return (
    <Card className="space-y-5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          <MapPin className="w-6 h-6 text-knot-emerald" aria-hidden="true" />
          <h2 className="text-title font-semibold text-zinc-50">
            Your countries
          </h2>
        </div>
        <Badge variant="emerald">
          {countries.length} {countries.length === 1 ? "country" : "countries"}
        </Badge>
      </div>

      <ConnectionMap mode="dots" nodes={mapNodes} />

      <div className="flex flex-wrap gap-2">
        {countries.map((c) => {
          const countryName =
            COUNTRIES.find((item) => item.code === c.country)?.name ?? c.country;
          return (
            <span
              key={c.country}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-body text-zinc-50"
            >
              <span aria-hidden="true">{countryToFlag(c.country)}</span>
              <span>{countryName}</span>
              <span className="text-label font-semibold text-knot-emerald tabular-nums">
                {c.n}
              </span>
            </span>
          );
        })}
      </div>
    </Card>
  );
}
