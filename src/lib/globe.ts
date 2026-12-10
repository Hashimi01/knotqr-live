/** Orthographic globe math + Natural Earth 110m data (public/world-110m.json, built once from public-domain data). */

export interface Country { a: string; n: string; l: [number, number]; r: number[][] }
export type LonLat = [number, number];
export interface View { lon: number; lat: number; R: number; cx: number; cy: number }

let worldPromise: Promise<Country[]> | null = null;
export function loadWorld(): Promise<Country[]> {
  worldPromise ??= fetch("/world-110m.json")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error("map"))))
    .then((d: { c: Country[] }) => d.c.filter((c) => c.a !== "AQ"))
    .catch((e) => {
      worldPromise = null;
      throw e;
    });
  return worldPromise;
}

const RAD = Math.PI / 180;

/** Returns [x, y, visible]. Hidden points are pushed onto the rim so filled shapes stay closed. */
export function project(lon: number, lat: number, v: View, alt = 1): [number, number, boolean] {
  const l = (lon - v.lon) * RAD, p = lat * RAD, p0 = v.lat * RAD;
  const cosP = Math.cos(p);
  const x = cosP * Math.sin(l);
  const y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * cosP * Math.cos(l);
  const z = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * cosP * Math.cos(l);
  if (alt === 1 && z < 0) {
    const k = 1 / (Math.hypot(x, y) || 1);
    return [v.cx + x * k * v.R, v.cy - y * k * v.R, false];
  }
  // A lifted point behind the globe is still visible once it rises outside the disc.
  return [v.cx + x * v.R * alt, v.cy - y * v.R * alt, z >= 0 || Math.hypot(x, y) * alt > 1];
}

function visibleCenter(c: Country, v: View) {
  const l = (c.l[0] - v.lon) * RAD, p = c.l[1] * RAD, p0 = v.lat * RAD;
  return Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l) > -0.45;
}

export function countryPath(c: Country, v: View): string {
  if (!visibleCenter(c, v) && c.a !== "RU" && c.a !== "CA" && c.a !== "US") return "";
  let d = "";
  for (const ring of c.r) {
    let seg = "", anyVisible = false;
    for (let i = 0; i < ring.length; i += 2) {
      const [x, y, vis] = project(ring[i] / 10, ring[i + 1] / 10, v);
      anyVisible ||= vis;
      seg += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }
    if (anyVisible) d += seg + "Z";
  }
  return d;
}

export function graticulePath(v: View): string {
  let d = "";
  const line = (pts: LonLat[]) => {
    let pen = false;
    for (const [lo, la] of pts) {
      const [x, y, vis] = project(lo, la, v);
      if (!vis) { pen = false; continue; }
      d += (pen ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      pen = true;
    }
  };
  for (let lo = -180; lo < 180; lo += 30) line(Array.from({ length: 37 }, (_, i) => [lo, -90 + i * 5] as LonLat));
  for (let la = -60; la <= 60; la += 30) line(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, la] as LonLat));
  return d;
}

/** Great-circle arc lifted above the surface. Returns "" when the arc is fully on the far side. */
export function arcPath(a: LonLat, b: LonLat, v: View): string {
  const toV = ([lo, la]: LonLat) => [Math.cos(la * RAD) * Math.cos(lo * RAD), Math.cos(la * RAD) * Math.sin(lo * RAD), Math.sin(la * RAD)];
  const A = toV(a), B = toV(b);
  const w = Math.acos(Math.min(1, Math.max(-1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
  const lift = 0.03 + Math.min(0.1, w * 0.06);
  let d = "", pen = false, shown = false;
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const s = w < 1e-6 ? [1 - t, t] : [Math.sin((1 - t) * w) / Math.sin(w), Math.sin(t * w) / Math.sin(w)];
    const P = [0, 1, 2].map((k) => s[0] * A[k] + s[1] * B[k]);
    const lon = Math.atan2(P[1], P[0]) / RAD, lat = Math.asin(Math.max(-1, Math.min(1, P[2]))) / RAD;
    const [x, y, vis] = project(lon, lat, v, 1 + lift * Math.sin(Math.PI * t));
    if (!vis) { pen = false; continue; }
    d += (pen ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    pen = shown = true;
  }
  return shown ? d : "";
}

export const CITY_COORDS: Record<string, LonLat> = {
  paris: [2.35, 48.86], casablanca: [-7.59, 33.57], tokyo: [139.65, 35.68], nouakchott: [-15.96, 18.07],
  london: [-0.13, 51.51], "new york": [-74.0, 40.71], cairo: [31.24, 30.04], dubai: [55.27, 25.2],
  seoul: [126.98, 37.57], "sao paulo": [-46.63, -23.55], berlin: [13.4, 52.52], singapore: [103.82, 1.35],
  rabat: [-6.84, 34.02], madrid: [-3.7, 40.42], riyadh: [46.68, 24.71], dakar: [-17.45, 14.69],
};

export function placeOf(world: Country[], country: string, city?: string | null): LonLat {
  const key = city?.trim().toLowerCase();
  if (key && CITY_COORDS[key]) return CITY_COORDS[key];
  const c = world.find((w) => w.a === country);
  return c ? c.l : [0, 20];
}

export function countryName(world: Country[], code: string): string {
  return world.find((w) => w.a === code)?.n ?? code;
}

/** Shortest-way rotation tween target (keeps longitude delta within ±180). */
export function towards(from: number, to: number) {
  let d = ((to - from + 540) % 360) - 180;
  if (d === -180) d = 180;
  return from + d;
}
