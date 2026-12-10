"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui";
import { arcPath, countryPath, graticulePath, project, towards, type Country, type LonLat, type View } from "@/lib/globe";

const SIZE = 400;
const R = 176;

export interface GlobeSvgProps {
  world: Country[];
  places: LonLat[];
  countries: string[];
  step: number;
  labels: string[];
  reducedMotion: boolean;
  onUserDrag: () => void;
}

/** Draws the globe imperatively (refs + rAF) so rotation stays smooth on phones. */
export function GlobeSvg({ world, places, countries, step, labels, reducedMotion, onUserDrag }: GlobeSvgProps) {
  const view = useRef<View>({ lon: places[0]?.[0] ?? 0, lat: Math.max(-50, Math.min(50, places[0]?.[1] ?? 20)), R, cx: SIZE / 2, cy: SIZE / 2 });
  const target = useRef<{ lon: number; lat: number } | null>(null);
  const arcProgress = useRef<number[]>(places.map((_, i) => (i === 0 ? 1 : 0)));
  const landRef = useRef<SVGPathElement>(null);
  const hiRef = useRef<SVGPathElement>(null);
  const activeRef = useRef<SVGPathElement>(null);
  const gratRef = useRef<SVGPathElement>(null);
  const arcRefs = useRef<(SVGPathElement | null)[]>([]);
  const routeRefs = useRef<(SVGPathElement | null)[]>([]);
  const dotRefs = useRef<(SVGGElement | null)[]>([]);
  const discRefs = useRef<(SVGCircleElement | null)[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const stepRef = useRef(step);
  stepRef.current = step;

  const draw = useCallback(() => {
    const v = view.current;
    const s = stepRef.current;
    discRefs.current.forEach((c, i) => c?.setAttribute("r", String(v.R + (i === 0 ? 3 : 0))));
    let land = "", hi = "", act = "";
    for (const c of world) {
      const d = countryPath(c, v);
      if (!d) continue;
      if (c.a === countries[s]) act += d;
      else if (countries.slice(0, s + 1).includes(c.a)) hi += d;
      else land += d;
    }
    landRef.current?.setAttribute("d", land);
    hiRef.current?.setAttribute("d", hi);
    activeRef.current?.setAttribute("d", act);
    gratRef.current?.setAttribute("d", graticulePath(v));
    for (let i = 1; i < places.length; i++) {
      const el = arcRefs.current[i];
      if (!el) continue;
      const p = arcProgress.current[i];
      const d = arcPath(places[i - 1], places[i], v);
      el.setAttribute("d", p > 0 ? d : "");
      routeRefs.current[i]?.setAttribute("d", d);
      el.style.strokeDashoffset = String(1 - p);
    }
    places.forEach((pl, i) => {
      const g = dotRefs.current[i];
      if (!g) return;
      const [x, y, vis] = project(pl[0], pl[1], v);
      g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      g.style.opacity = vis ? (i <= s ? "1" : "0.45") : "0";
    });
  }, [world, places, countries]);

  // Animation loop: rotation tween + arc draw-in. Stops itself when idle.
  const raf = useRef(0);
  const tick = useCallback(() => {
    let busy = false;
    const v = view.current, t = target.current;
    if (t) {
      const k = reducedMotion ? 1 : 0.09;
      v.lon += (t.lon - v.lon) * k;
      v.lat += (t.lat - v.lat) * k;
      if (Math.abs(t.lon - v.lon) < 0.05 && Math.abs(t.lat - v.lat) < 0.05) target.current = null;
      else busy = true;
    }
    arcProgress.current = arcProgress.current.map((p, i) => {
      const goal = i <= stepRef.current ? 1 : 0;
      if (p === goal) return p;
      const next = reducedMotion || goal === 0 ? goal : Math.min(1, p + 0.035);
      if (next !== goal) busy = true;
      return next;
    });
    draw();
    raf.current = busy ? requestAnimationFrame(tick) : 0;
  }, [draw, reducedMotion]);
  const kick = useCallback(() => { if (!raf.current) raf.current = requestAnimationFrame(tick); }, [tick]);

  // Rotate only when the step really changes, never on re-render (that fought the mouse drag).
  const lastStep = useRef(-1);
  useEffect(() => {
    if (lastStep.current === step) { draw(); return; }
    lastStep.current = step;
    const p = places[step];
    if (p) target.current = { lon: towards(view.current.lon, p[0]), lat: Math.max(-50, Math.min(50, p[1] * 0.8)) };
    draw();
    kick();
  }, [step, places, kick, draw]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const zoomTo = useCallback((z: number) => {
    view.current.R = R * Math.max(1, Math.min(4, z));
    kick();
  }, [kick]);
  const zoomBy = (f: number) => zoomTo((view.current.R / R) * f);

  // Mouse wheel zoom (needs a non-passive listener to stop page scroll).
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => { e.preventDefault(); zoomTo((view.current.R / R) * Math.exp(-e.deltaY * 0.0015)); };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomTo]);

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.current.R / R };
      drag.current = null;
      return;
    }
    drag.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    target.current = null;
    onUserDrag();
  };
  const onMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      zoomTo(pinch.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / (pinch.current.dist || 1)));
      return;
    }
    if (!drag.current) return;
    const v = view.current;
    const speed = 0.35 / (v.R / R);
    v.lon -= (e.clientX - drag.current.x) * speed;
    v.lat = Math.max(-70, Math.min(70, v.lat + (e.clientY - drag.current.y) * speed));
    drag.current = { x: e.clientX, y: e.clientY };
    kick();
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    drag.current = null;
  };

  return (
    <div className="relative w-full max-w-[420px] mx-auto">
    <svg
      ref={svgRef}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="w-full block touch-none select-none cursor-grab active:cursor-grabbing"
      role="img"
      aria-label={`Globe showing ${labels.length} people in the chain`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <defs>
        <radialGradient id="globe-ocean" cx="36%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#1E1E25" />
          <stop offset="100%" stopColor="#0B0B0E" />
        </radialGradient>
        <radialGradient id="globe-shade" cx="36%" cy="30%" r="72%">
          <stop offset="55%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
      </defs>
      <circle ref={(el) => { discRefs.current[0] = el; }} cx={SIZE / 2} cy={SIZE / 2} r={R + 3} fill="none" stroke="#3ECF8E" strokeOpacity={0.1} strokeWidth={4} />
      <circle ref={(el) => { discRefs.current[1] = el; }} cx={SIZE / 2} cy={SIZE / 2} r={R} fill="url(#globe-ocean)" />
      <path ref={gratRef} fill="none" stroke="#27272A" strokeWidth={0.6} />
      <path ref={landRef} fill="#27272A" stroke="#09090B" strokeWidth={0.5} />
      <path ref={hiRef} fill="rgb(62 207 142 / 0.18)" stroke="rgb(62 207 142 / 0.5)" strokeWidth={0.6} />
      <path ref={activeRef} fill="rgb(62 207 142 / 0.38)" stroke="#3ECF8E" strokeWidth={0.8} />
      <circle ref={(el) => { discRefs.current[2] = el; }} cx={SIZE / 2} cy={SIZE / 2} r={R} fill="url(#globe-shade)" pointerEvents="none" />
      <circle ref={(el) => { discRefs.current[3] = el; }} cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="#3ECF8E" strokeOpacity={0.25} />
      {places.map((_, i) =>
        i === 0 ? null : (
          <path key={`r${i}`} ref={(el) => { routeRefs.current[i] = el; }} fill="none" stroke="#A1A1AA"
            strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="3 5" strokeLinecap="round" />
        )
      )}
      {places.map((_, i) =>
        i === 0 ? null : (
          <path key={`a${i}`} ref={(el) => { arcRefs.current[i] = el; }} fill="none" stroke="#3ECF8E" strokeWidth={2.5}
            strokeLinecap="round" pathLength={1} strokeDasharray="1 1" />
        )
      )}
      {places.map((_, i) => (
        <g key={`d${i}`} ref={(el) => { dotRefs.current[i] = el; }} style={{ transition: "opacity 200ms" }}>
          <circle r={i === step ? 7 : 5} fill={i <= step ? "#3ECF8E" : "#A1A1AA"} stroke="#09090B" strokeWidth={2} />
          {i === step && (
            <text y={-14} textAnchor="middle" className="fill-zinc-50 text-[13px] font-semibold"
              stroke="#09090B" strokeWidth={4} paintOrder="stroke">
              {labels[i]}
            </text>
          )}
        </g>
      ))}
    </svg>
    <div className="absolute bottom-1 end-1 flex flex-col gap-2">
      <Button variant="secondary" size="md" aria-label="Zoom in" onClick={() => zoomBy(1.5)} iconLeft={<Plus className="w-5 h-5" aria-hidden />} />
      <Button variant="secondary" size="md" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.5)} iconLeft={<Minus className="w-5 h-5" aria-hidden />} />
    </div>
    </div>
  );
}
