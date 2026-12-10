# KnotQR — rules for any coding agent working here

Source of truth: `KnotQR.md` (plan, SQL, scope). Read it before changing anything.
Context: solo competition build, live demo on ~250 phones in one room. Ship a product that never breaks; nothing else matters.

## Scope (owner decisions, latest wins)
IN scope:
- Combined conditions on one capsule (crowd + time + once, any mix) and **live presence** (crowd count drops when a viewer leaves; the message re-locks on every screen).
- **Connection globe**: interactive SVG orthographic globe (own math in `src/lib/globe.ts`, countries from `public/world-110m.json`, Natural Earth 110m), drag to rotate, step-by-step journey along the chain. No map library, no tiles.
- **Dashboard on `/me`**: tabs Me / Friends / Messages (status only; message text never leaves the browser). SQL: `supabase/migration_v4.sql`.
- **Profile editing** on `/me`: name, country, city. Photo comes from the Google account (`avatar_url`), with initials as fallback. No photo upload.
OUT of scope:
- Friend requests / accept-reject screens. Scanning a personal code links both people directly.
- Multi-language UI, i18n libraries. UI is English only; user text may be any language (`dir="auto"` on message text).
- Admin links, reporting, word filters, cookies, bot checks.
- New dependencies. Allowed: next, react, @supabase/supabase-js, qrcode, lucide-react, tailwind, react-globe.gl (WebGL globe, loaded only where the globe shows; SVG globe is the fallback).

## UI rules
1. **Mobile first, one job per screen.** Each page has ONE primary action, full-width, at least 48px tall, in the thumb zone. No secondary buttons competing with it.
2. **Readable in a crowded room:** body text ≥ 16px, labels ≥ 13px. **Never `text-[11px]` or smaller.** Contrast ≥ 4.5:1 (zinc-400 on zinc-950 is the minimum for secondary text).
3. **Show mode (`?show=1`) is for a projector:** QR ≥ 60vh, counter in viewport units (`text-[18vw]` or similar), nothing else on screen except the one-line prompt. No navbar, no footer, no small text.
4. **Restrained palette:** zinc background, ONE accent (`knot-emerald`). Amber only for countdown/warning, rose only for errors/burn. No gradients, no glows, no glassmorphism, no rainbow states.
5. **Motion with purpose only:** counter tick, the unlock moment, chain nodes appearing one by one (`animate-node-pop`), map lines drawing once along the chain. Nothing loops forever on idle screens. Respect `prefers-reduced-motion`.
6. **States are mandatory and explicit** on every screen: loading (skeleton, not a spinner over blank), locked, open, burned, missing, error with a retry button. Never a blank page.
7. **Copy:** short, plain, human. One sentence per state. Examples: "12 of 15 people scanned", "Opens in 04:32", "This message can be read once. Reveal?", "You are 4 degrees apart".
8. **Chain display:** a single horizontal row (wraps on small screens): avatar initial + name + flag per node, arrow between nodes, degree count above it in large type. No graph library.
9. **No emoji as UI icons** (lucide only). Emoji flags in the chain are the one exception.
10. **Keep files small.** A page over ~250 lines must be split into components. Delete dead code and exploratory comments ("Wait: …", "Safer: …") — comments state facts, not thinking.

## Data-flow rules (they protect the live demo)
- Phones **poll** `capsule_counters` every 2 s; only `?show=1` subscribes to Realtime (one connection).
  Live presence on phones = `heartbeat_capsule` every 5 s + `leave_capsule` on `pagehide`/`visibilitychange:hidden` (use `navigator.sendBeacon`-style fire-and-forget), not one Realtime channel per phone.
- Show mode never calls `scan_capsule`; on `opened` it calls `peek_capsule`.
- `once` capsules: never call `scan_capsule` on load — only on the "Reveal once" tap.
- Waiting phones call `peek_capsule` once when `opened` flips, then stop polling.
- Call RPCs from the client after mount only (link-preview bots must not count or burn).
- Encryption key stays after `#` in the URL; never send it to the server or log it.

## Before saying "done"
- `npx tsc --noEmit` passes and `npm run build` passes.
- Tested at 375px width and in show mode at 1920×1080.
- Every screen above shows each of its states correctly.
