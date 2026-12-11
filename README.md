# KnotQR

**One QR. Secrets that wait for the room.**

KnotQR answers two questions with a QR code:

- **Are you connected to this stranger?** Scan anyone's personal QR and a 3D globe reveals the hidden chain of friends linking you, hop by hop, across countries.
- **Can a room unlock a secret together?** A message stays locked until enough people in the room scan it, until a set time, or until the first person reads it.

- **Live demo:** https://knotqr-live.vercel.app
- **Try it in 30 seconds:** https://knotqr-live.vercel.app/sample (simulated, no setup)
- **Built for:** Supabase Builder Day, Nouakchott

---

## Why

### 1. Are you connected to anyone in the world?

You probably know someone who knows someone who knows a stranger on the other side of the planet. The "six degrees of separation" idea says that any two people on Earth are linked by a short chain of acquaintances. KnotQR makes that chain **visible**.

Every person gets a personal QR. When two people scan each other, they become linked. When you scan a stranger's code, KnotQR searches the network of friendships for the shortest path between you, then draws it on a 3D globe: *you (Nouakchott) → a friend in Paris → her colleague in Casablanca → his cousin in Tokyo → the stranger in Seoul.*

Each meeting at an event adds a new link, so the network grows and the chains between strangers get shorter. A random encounter becomes a story: "we were only 3 people apart."

### 2. Secrets that wait for the room

Events, classrooms and meetups all have the same problem: a link shared in the room reaches people one by one, with no feeling that the room is doing something together. KnotQR makes the room the key. The capsule opens on every phone at the same second, when the crowd is actually there.

## What you can do

| Feature | How it works |
|---|---|
| **Crowd lock** | The capsule opens when N people have scanned it (default 3). A realtime counter shows the room filling up. |
| **Time lock** | It counts down to a moment you choose. |
| **Read once** | The first reader sees it, then it burns. |
| **Live presence** | If people leave, it locks again on every screen. |
| **Projector view** | A big QR plus a live counter for the room screen. |
| **Personal QR** | Scan someone's code and you become connected. |
| **Connection globe** | A 3D WebGL globe traces the shortest chain between two people (up to 6 hops), country by country. It falls back to SVG on devices without WebGL. |
| **Dashboard** | `/me` lists your friends and the capsules you created, with their status. |
| **One-tap join** | Type a name and you are in, with no password. Google sign-in can be linked later to keep your profile and photo. |

## How to try it (2 phones)

1. Open https://knotqr-live.vercel.app/create, write a message, and keep **"A crowd scans it"** with 3 people.
2. Open **"Open on a projector"** on a laptop, or show the QR on screen.
3. Scan it with 2 or 3 phones and watch the counter. The message appears everywhere at once.

No time? Open https://knotqr-live.vercel.app/globe-demo: a real shortest-path search across the seeded demo network, from Nouadhibou to Buenos Aires.

To see your own chain, open `/me`, join with your name, and scan a friend's personal QR. Demo people from 40 cities are seeded (codes `demo101` to `demo140`) so chains are visible right away.

## Security model

- **End-to-end encrypted:** AES-256-GCM in the browser with the Web Crypto API. The key lives only after the `#` in the link, and browsers never send that part to a server.
- **Supabase stores ciphertext only:** the server counts scans and decides *when* a lock opens. It can never read the message.
- **RLS on every table:** clients never touch tables directly. All state changes go through `security definer` Postgres functions that validate input.
- **Anonymous auth with an upgrade path:** guests get a real Supabase user. `linkIdentity` attaches Google to the same account, so nothing is lost.
- **Load-safe by design:** phones poll every 2 s and send a heartbeat every 5 s. Leaving the page sends a `keepalive` leave call. Only the projector uses a Realtime subscription.

## Architecture

```
Browser (Next.js 15, React 19)
 ├─ Web Crypto: encrypt / decrypt (key stays in the URL #fragment)
 ├─ supabase-js: RPC calls + Realtime (projector)
 └─ react-globe.gl (WebGL) / SVG fallback
            │
Supabase
 ├─ Auth: anonymous + Google (identity linking)
 ├─ Postgres: capsules, capsule_scans, capsule_counters, profiles, friendships
 │    └─ RLS on every table, writes only through security-definer RPCs
 └─ Realtime: capsule_counters → projector
```

Key Postgres functions:

| Function | Role |
|---|---|
| `create_capsule_v2` | stores ciphertext and lock conditions |
| `scan_capsule` | counts a unique scan and returns the ciphertext only when the lock is open |
| `heartbeat_capsule` / `leave_capsule` | live presence |
| `peek_capsule` | public status without content |
| `scan_person` | connects two people |
| `find_chain` | breadth-first search over friendships, at most 6 hops |
| `my_capsules` / `my_friends` | dashboard data, authenticated only |
| `demo_chain` | read-only BFS limited to seeded demo profiles, for `/globe-demo` |

## Tech stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth, Realtime) · react-globe.gl · lucide-react · qrcode · Vercel

## Run locally

```bash
git clone https://github.com/Hashimi01/knotqr-live.git
cd knotqr-live
npm install
```

1. Create a Supabase project. Open the SQL Editor and run `supabase/all-in-one.sql` once. Optionally run `supabase/seed_world.sql` for the 40 demo people.
2. In **Authentication → Providers**, enable **Anonymous sign-ins** (and Google if you want it).
3. Add your site URL to **Authentication → URL Configuration → Redirect URLs** (for example `http://localhost:3000/**`).
4. Create `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-ANON-KEY
```

5. Start the app:

```bash
npm run dev
```

Only the public anon key is used. The service role key is never needed.

## Routes

| Route | Page |
|---|---|
| `/` | Landing |
| `/create` | Create a capsule |
| `/c/[id]#k=…` | Scan / unlock a capsule (add `?show=1` for the projector view) |
| `/sample` | Simulated unlock demo |
| `/globe-demo` | Read-only shortest chain across the seeded demo network |
| `/me` | Personal QR, friends, capsules |
| `/u/[code]` | Someone's personal QR: connect and see the chain |

## Project structure

```
src/app/          routes (landing, create, c/[id], me, u/[code], sample)
src/components/   ui kit, capsule, create, globe, me, auth, landing
src/hooks/        useProfile, useConnectPerson, useDashboard, …
src/lib/          crypto.ts, globe.ts, auth.ts, supabase.ts
supabase/         migrations v1–v5, all-in-one.sql, seeds
```

## Roadmap

- QR posters with event branding
- Multi-language interface (Arabic, French)
- Organizer analytics: peak room size and unlock time
