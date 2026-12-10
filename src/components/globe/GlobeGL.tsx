"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import type { Country, LonLat } from "@/lib/globe";

// 1x1 dark pixel: solid ocean without downloading a texture.
const OCEAN = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mMwMDH5DwAC2AF/7cwd4QAAAABJRU5ErkJggg==";
const EMERALD = "#3ECF8E";

export interface GlobeGLProps {
  world: Country[];
  places: LonLat[];
  countries: string[];
  step: number;
  labels: string[];
  onUserDrag: () => void;
}

type Feature = { type: "Feature"; properties: { a: string }; geometry: { type: "MultiPolygon"; coordinates: number[][][][] } };

/** WebGL globe: flying camera, animated travel-style arcs, pulsing current person. */
export default function GlobeGL({ world, places, countries, step, labels, onUserDrag }: GlobeGLProps) {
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

  const reached = useMemo(() => new Set(countries.slice(0, step + 1)), [countries, step]);
  const arcs = useMemo(
    () =>
      places.slice(1).map((p, i) => ({
        startLng: places[i][0], startLat: places[i][1], endLng: p[0], endLat: p[1], done: i + 1 <= step,
      })),
    [places, step]
  );
  const points = useMemo(() => places.map((p, i) => ({ lng: p[0], lat: p[1], i })), [places]);
  const rings = useMemo(() => (places[step] ? [{ lng: places[step][0], lat: places[step][1] }] : []), [places, step]);
  const label = useMemo(() => (places[step] ? [{ lng: places[step][0], lat: places[step][1], text: labels[step] }] : []), [places, step, labels]);

  // Fly to the current person on every step.
  useEffect(() => {
    const p = places[step];
    if (p && ref.current) ref.current.pointOfView({ lat: p[1], lng: p[0], altitude: 1.9 }, 1100);
  }, [step, places]);

  return (
    <div ref={box} className="w-full max-w-[420px] mx-auto aspect-square touch-none" onPointerDown={onUserDrag} onWheel={onUserDrag}>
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
        polygonCapColor={(f) => (reached.has((f as Feature).properties.a) ? "rgba(62,207,142,0.45)" : "#2A2A31")}
        polygonSideColor={() => "rgba(0,0,0,0)"}
        polygonStrokeColor={() => "#09090B"}
        polygonAltitude={(f) => (reached.has((f as Feature).properties.a) ? 0.012 : 0.006)}
        polygonsTransitionDuration={400}
        arcsData={arcs}
        arcColor={(a: object) => ((a as { done: boolean }).done ? [EMERALD, "#A7F3D0"] : "rgba(161,161,170,0.35)")}
        arcStroke={(a) => ((a as { done: boolean }).done ? 0.9 : 0.35)}
        arcAltitudeAutoScale={0.45}
        arcDashLength={(a) => ((a as { done: boolean }).done ? 0.5 : 0.08)}
        arcDashGap={(a) => ((a as { done: boolean }).done ? 0.25 : 0.06)}
        arcDashAnimateTime={(a) => ((a as { done: boolean }).done ? 1600 : 0)}
        arcsTransitionDuration={600}
        pointsData={points}
        pointColor={(p) => ((p as { i: number }).i <= step ? EMERALD : "#A1A1AA")}
        pointAltitude={0.02}
        pointRadius={(p) => ((p as { i: number }).i === step ? 0.9 : 0.55)}
        pointsTransitionDuration={300}
        ringsData={rings}
        ringColor={() => (t: number) => `rgba(62,207,142,${1 - t})`}
        ringMaxRadius={5}
        ringPropagationSpeed={3}
        ringRepeatPeriod={900}
        labelsData={label}
        labelText="text"
        labelColor={() => "#FAFAFA"}
        labelSize={1.4}
        labelDotRadius={0}
        labelAltitude={0.03}
        labelResolution={3}
      />
    </div>
  );
}
