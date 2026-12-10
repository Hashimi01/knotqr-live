/** Full capsule links (with #k= key) live only on the creator's device. */
const KEY = "knot.myCapsules";

export interface SavedCapsule { id: string; url: string; stageUrl: string }

export function saveCapsuleLink(c: SavedCapsule) {
  try {
    const all = loadCapsuleLinks();
    all[c.id] = c;
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* storage full or blocked: the dashboard just hides the copy button */ }
}

export function loadCapsuleLinks(): Record<string, SavedCapsule> {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}
