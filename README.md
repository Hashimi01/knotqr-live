# KnotQR

**One QR. Secrets that wait for the room.**

KnotQR turns a single QR code into a shared moment. A message is locked until enough people in the room scan it, until a set time, or until the first person reads it. A second QR, your personal one, shows on a 3D globe how you are connected to anyone, hop by hop across countries.

- **Live demo:** https://knotqr-live.vercel.app
- **Try it in 30 seconds:** https://knotqr-live.vercel.app/sample (simulated, no setup)
- **Built for:** Supabase Builder Day, Nouakchott

---

## Why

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

To see the globe, open `/me`, join with your name, and scan a friend's personal QR. Demo people from 40 cities are seeded (codes `demo101` to `demo140`) so chains are visible right away.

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
| `/me` | Personal QR, friends, capsules |
| `/u/[code]` | Someone's personal QR: connect and see the chain |

## Project structure

```
src/app/          routes (landing, create, c/[id], me, u/[code], sample)
src/components/   ui kit, capsule, create, globe, me, auth, landing
src/hooks/        useProfile, useConnectPerson, useDashboard, …
src/lib/          crypto.ts, globe.ts, auth.ts, supabase.ts
supabase/         migrations v1–v4, all-in-one.sql, seeds
```

## Roadmap

- QR posters with event branding
- Multi-language interface (Arabic, French)
- Organizer analytics: peak room size and unlock time
