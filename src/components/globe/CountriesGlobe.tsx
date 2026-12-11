"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import type { Country, LonLat } from "@/lib/globe";

const OCEAN = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mMwMDH5DwAC2AF/7cwd4QAAAABJRU5ErkJggg==";
const EMERALD = "#3ECF8E";

export interface CountriesGlobeProps {
  world: Country[];
  home: LonLat;
  homeCountry: string;
  /** Friend countries with their place on the globe. */
  targets: { code: string; at: LonLat }[];
}

type Feature = { type: "Feature"; properties: { a: string }; geometry: { type: "MultiPolygon"; coordinates: number[][][][] } };

/** WebGL globe: your country pulses, animated arcs reach every friend country. */
export default function CountriesGlobe({ world, home, homeCountry, targets }: CountriesGlobeProps) {
  const ref = useRef<GlobeMethods | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(360);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const features = useMemo<Feature[]>(
    () =>
      world.map((c) => ({
        type: "Feature",
        properties: { a: c.a },
        geometry: {
          type: "MultiPolygon",
          coordinates: c.r.map((ring) => {
            const pts: number[][] = [];
            for (let i = 0; i < ring.length; i += 2) pts.push([ring[i] / 10, ring[i + 1] / 10]);
            pts.push(pts[0]);
            return [pts];
          }),
        },
      })),
    [world]
  );

  const friendSet = useMemo(() => new Set(targets.map((t) => t.code)), [targets]);
  const arcs = useMemo(
    () => targets.filter((t) => t.code !== homeCountry).map((t) => ({ startLng: home[0], startLat: home[1], endLng: t.at[0], endLat: t.at[1] })),
    [targets, home, homeCountry]
  );
  const points = useMemo(() => [{ lng: home[0], lat: home[1], self: true }, ...targets.map((t) => ({ lng: t.at[0], lat: t.at[1], self: false }))], [home, targets]);
  const rings = useMemo(() => [{ lng: home[0], lat: home[1] }], [home]);

  // Start above home, then rotate slowly until the user takes over.
  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    g.pointOfView({ lat: home[1], lng: home[0], altitude: 2.2 }, 0);
    const c = g.controls();
    c.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    c.autoRotateSpeed = 0.6;
    c.enableZoom = true;
  }, [home, size]);

  const stopRotate = () => {
    const c = ref.current?.controls();
    if (c) c.autoRotate = false;
  };

  return (
    <div ref={box} className="w-full max-w-[380px] mx-auto aspect-square touch-none cursor-grab active:cursor-grabbing" onPointerDown={stopRotate} onWheel={stopRotate}>
      <Globe
        ref={ref}
        width={size}
        height={size}
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl={OCEAN}
        showAtmosphere
        atmosphereColor={EMERALD}
        atmosphereAltitude={0.14}
        polygonsData={features}
        polygonCapColor={(f) => {
          const a = (f as Feature).properties.a;
          return a === homeCountry ? "rgba(62,207,142,0.75)" : friendSet.has(a) ? "rgba(62,207,142,0.4)" : "#2A2A31";
        }}
        polygonSideColor={() => "rgba(0,0,0,0)"}
        polygonStrokeColor={() => "#09090B"}
        polygonAltitude={(f) => (friendSet.has((f as Feature).properties.a) || (f as Feature).properties.a === homeCountry ? 0.012 : 0.006)}
        arcsData={arcs}
        arcColor={() => [EMERALD, "#A7F3D0"]}
        arcStroke={0.7}
        arcAltitudeAutoScale={0.45}
        arcDashLength={0.45}
        arcDashGap={0.3}
        arcDashInitialGap={(a) => (arcs.indexOf(a as (typeof arcs)[number]) % 4) * 0.25}
        arcDashAnimateTime={2200}
        pointsData={points}
        pointColor={(p) => ((p as { self: boolean }).self ? "#FAFAFA" : EMERALD)}
        pointAltitude={0.02}
        pointRadius={(p) => ((p as { self: boolean }).self ? 0.8 : 0.5)}
        ringsData={rings}
        ringColor={() => (t: number) => `rgba(62,207,142,${1 - t})`}
        ringMaxRadius={5}
        ringPropagationSpeed={2.5}
        ringRepeatPeriod={1100}
      />
    </div>
  );
}
