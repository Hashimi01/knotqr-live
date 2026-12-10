"use client";

import React from "react";
import { Network } from "lucide-react";
import { Avatar, Card } from "@/components/ui";
import { countryToFlag } from "@/lib/utils";

export interface MapNode {
  name: string;
  country: string;
  city?: string | null;
  avatar_url?: string | null;
  isSelf?: boolean;
  count?: number;
}

const CITY_COORDS: Record<string, [number, number]> = {
  paris: [48.8566, 2.3522],
  casablanca: [33.5731, -7.5898],
  tokyo: [35.6762, 139.6503],
  nouakchott: [18.0735, -15.9582],
  london: [51.5074, -0.1278],
  "new york": [40.7128, -74.006],
  cairo: [30.0444, 31.2357],
  dubai: [25.2048, 55.2708],
  seoul: [37.5665, 126.978],
  "sao paulo": [-23.5505, -46.6333],
  berlin: [52.52, 13.405],
  singapore: [1.3521, 103.8198],
};

const COUNTRY_COORDS: Record<string, [number, number]> = {
  MR: [20.2, -10.9],
  MA: [31.79, -7.09],
  FR: [46.22, 2.21],
  JP: [36.2, 138.25],
  US: [37.09, -95.71],
  GB: [55.37, -3.43],
  DE: [51.16, 10.45],
  EG: [26.82, 30.8],
  AE: [23.42, 53.84],
  SA: [23.88, 45.07],
  KR: [35.9, 127.76],
  SG: [1.35, 103.81],
  BR: [-14.23, -51.92],
  CA: [56.13, -106.34],
  ES: [40.46, -3.74],
  IT: [41.87, 12.56],
  NL: [52.13, 5.29],
  TR: [38.96, 35.24],
  IN: [20.59, 78.96],
  SN: [14.49, -14.45],
  TN: [33.88, 9.53],
  DZ: [28.03, 1.65],
};

// Simplified world continent outline combined into one SVG path on a 1000x500 canvas
const WORLD_OUTLINE_PATH =
  "M 70 85 L 150 55 L 250 65 L 295 105 L 255 155 L 220 205 L 185 225 L 150 185 L 115 150 L 75 115 Z " +
  "M 230 245 L 290 240 L 345 280 L 325 360 L 285 435 L 250 420 L 235 335 L 215 280 Z " +
  "M 455 75 L 545 65 L 580 100 L 560 140 L 515 145 L 470 135 L 450 105 Z " +
  "M 455 155 L 540 150 L 595 190 L 585 275 L 540 365 L 495 360 L 465 275 L 435 215 Z " +
  "M 565 65 L 745 55 L 875 90 L 855 165 L 795 210 L 725 235 L 650 220 L 595 180 L 565 130 Z " +
  "M 865 130 L 895 125 L 890 165 L 860 160 Z " +
  "M 770 315 L 865 305 L 895 355 L 855 405 L 780 390 L 755 345 Z";

function project(lat: number, lon: number): { x: number; y: number } {
  return {
    x: ((lon + 180) / 360) * 1000,
    y: ((90 - lat) / 180) * 500,
  };
}

function getCoords(country: string, city?: string | null): [number, number] {
  if (city) {
    const key = city.trim().toLowerCase();
    if (CITY_COORDS[key]) return CITY_COORDS[key];
  }
  return COUNTRY_COORDS[country.toUpperCase()] ?? [20, 0];
}

export interface ConnectionMapProps {
  nodes: MapNode[];
  mode?: "chain" | "dots";
  degrees?: number | null;
}

export function ConnectionMap({
  nodes,
  mode = "chain",
  degrees = null,
}: ConnectionMapProps) {
  const points = nodes.map((n, idx) => {
    const [lat, lon] = getCoords(n.country, n.city);
    const { x, y } = project(lat, lon);
    // Slight deterministic offset if consecutive nodes share the same city/country
    const spread = idx * 1.2;
    return { ...n, x: x + spread, y: y - spread, idx };
  });

  const degreeText =
    degrees === null
      ? "Direct link"
      : degrees === 1
      ? "1 degree"
      : `${degrees} degrees`;

  return (
    <Card className="space-y-4">
      {mode === "chain" && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-label text-zinc-400">Connection distance</p>
            <p className="text-display font-bold text-zinc-50 leading-tight">
              {degreeText}
            </p>
          </div>
          <Network
            className="w-6 h-6 text-knot-emerald shrink-0"
            aria-hidden="true"
          />
        </div>
      )}

      <div className="relative w-full aspect-[2/1] bg-zinc-950 border border-zinc-800 rounded-lg overflow-hidden">
        <svg
          viewBox="0 0 1000 500"
          className="w-full h-full block select-none"
          role="img"
          aria-label={
            mode === "chain"
              ? "World map tracing the connection path"
              : "World map showing countries of your connections"
          }
        >
          <path
            d={WORLD_OUTLINE_PATH}
            fill="#141418"
            stroke="#27272A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {mode === "chain" &&
            points.slice(0, -1).map((from, idx) => {
              const to = points[idx + 1];
              const mx = (from.x + to.x) / 2;
              const dist = Math.hypot(to.x - from.x, to.y - from.y);
              const my = Math.min(from.y, to.y) - Math.max(24, dist * 0.22);
              const d = `M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`;
              const approxLen = Math.max(80, Math.round(dist * 1.35));

              return (
                <path
                  key={`hop-${from.idx}-${to.idx}`}
                  d={d}
                  fill="none"
                  stroke="#3ECF8E"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={approxLen}
                  strokeDashoffset={approxLen}
                  className="animate-draw-in"
                  style={{ animationDelay: `${idx * 400}ms` }}
                />
              );
            })}

          {mode === "dots" &&
            points.map((pt) => (
              <circle
                key={`dot-${pt.idx}-${pt.country}`}
                cx={pt.x}
                cy={pt.y}
                r={pt.isSelf ? 7 : 6}
                fill={pt.isSelf ? "#FAFAFA" : "#3ECF8E"}
                stroke="#09090B"
                strokeWidth="2"
              />
            ))}
        </svg>

        {mode === "chain" &&
          points.map((pt) => (
            <div
              key={`avatar-${pt.idx}-${pt.name}`}
              style={{
                left: `${(pt.x / 1000) * 100}%`,
                top: `${(pt.y / 500) * 100}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              title={`${pt.isSelf ? "You" : pt.name} (${countryToFlag(pt.country)})`}
            >
              <Avatar
                name={pt.name}
                avatarUrl={pt.avatar_url}
                size="sm"
                highlighted={pt.isSelf || pt.idx === points.length - 1}
              />
            </div>
          ))}
      </div>
    </Card>
  );
}
