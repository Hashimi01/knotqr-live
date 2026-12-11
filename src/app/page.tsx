"use client";

import Link from "next/link";
import { ArrowRight, Clock, Flame, Globe2, KeyRound, QrCode, Radio, ScanLine, ShieldCheck, Users, Zap } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Card, getButtonClasses } from "@/components/ui";
import { DemoGlobe } from "@/components/landing/DemoGlobe";

const STEPS = [
  { icon: QrCode, title: "Write & lock", text: "Type a message. It is encrypted on your phone before it leaves it." },
  { icon: ScanLine, title: "Share one QR", text: "People scan it. No app, no sign-up. A live counter shows the room filling up." },
  { icon: Globe2, title: "See the knot", text: "Scan someone's personal code and a 3D globe shows how you are connected, hop by hop." },
];

const LOCKS = [
  { icon: Users, title: "Crowd", text: "Opens when 3 people (or 300) have scanned. Every phone unlocks at the same second." },
  { icon: Clock, title: "Time", text: "Counts down to a moment you choose." },
  { icon: Flame, title: "Read once", text: "The first reader sees it, then it burns." },
  { icon: Radio, title: "Live presence", text: "If people leave, it locks again on every screen." },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4">
        <section className="pt-8 pb-10 sm:pt-20 text-center space-y-6 animate-node-pop">
          <p className="inline-flex items-center gap-2 h-9 px-3 rounded-full border border-zinc-800 text-label text-zinc-400">
            <Zap className="w-4 h-4 text-knot-emerald" aria-hidden /> Built with Supabase · Builder Day Nouakchott
          </p>
          <h1 className="text-[1.625rem] min-[400px]:text-[1.75rem] sm:text-hero font-bold tracking-tight leading-tight sm:leading-none">
            Together in one room.<br />
            <span className="text-knot-emerald">Connected across the world.</span>
          </h1>
          <p className="text-title text-zinc-400 max-w-xl mx-auto">
            Scan together to unlock an encrypted secret — and trace the chain of friends linking anyone on a 3D globe.
          </p>
          <p className="text-label text-zinc-400">
            No account. Under a minute. ·{" "}
            <Link href="/sample" className="text-knot-emerald underline underline-offset-4">Try secret unlock</Link>
            {" "}·{" "}
            <Link href="/globe-demo" className="text-sky-400 underline underline-offset-4">Explore 3D globe</Link>
          </p>
          <div className="grid sm:grid-cols-2 gap-3 text-left">
            <Link href="/create" className="group rounded-2xl border border-knot-emerald/40 bg-knot-emerald/10 p-5 space-y-2 transition hover:bg-knot-emerald/15 focus-visible:outline-2 focus-visible:outline-knot-emerald">
              <Users className="w-6 h-6 text-knot-emerald" aria-hidden />
              <span className="block text-title font-semibold">Unlock a secret together</span>
              <span className="block text-body text-zinc-400">Reveal one message when the group is ready.</span>
              <span className="inline-flex items-center gap-1 text-label font-semibold text-knot-emerald">Create a capsule <ArrowRight className="w-4 h-4 transition group-hover:translate-x-1" aria-hidden /></span>
            </Link>
            <Link href="/me" className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2 transition hover:border-zinc-700 focus-visible:outline-2 focus-visible:outline-knot-emerald">
              <Globe2 className="w-6 h-6 text-sky-400" aria-hidden />
              <span className="block text-title font-semibold">Find your connection</span>
              <span className="block text-body text-zinc-400">Scan someone&apos;s QR and see on a 3D globe how you&apos;re connected, across countries.</span>
              <span className="inline-flex items-center gap-1 text-label font-semibold text-sky-400">Get my personal QR <ArrowRight className="w-4 h-4 transition group-hover:translate-x-1" aria-hidden /></span>
            </Link>
          </div>
        </section>

        <section aria-labelledby="demo" className="pb-14 space-y-4">
          <h2 id="demo" className="text-heading font-bold text-center">Six people. Five countries. One chain.</h2>
          <p className="text-body text-zinc-400 text-center">Drag the globe, zoom in, tap a step.</p>
          <DemoGlobe />
        </section>

        <section aria-labelledby="how" className="pb-14 space-y-6">
          <h2 id="how" className="text-heading font-bold text-center">How it works</h2>
          <ol className="grid sm:grid-cols-3 gap-4">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <Card className="h-full space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-knot-emerald/15 text-knot-emerald inline-flex items-center justify-center text-body font-bold tabular-nums">{i + 1}</span>
                    <s.icon className="w-5 h-5 text-zinc-400" aria-hidden />
                  </div>
                  <h3 className="text-title font-semibold">{s.title}</h3>
                  <p className="text-body text-zinc-400">{s.text}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="locks" className="pb-14 space-y-6">
          <h2 id="locks" className="text-heading font-bold text-center">Mix any locks on one message</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {LOCKS.map((l) => (
              <Card key={l.title} className="flex gap-4 items-start">
                <l.icon className="w-6 h-6 text-amber-500 shrink-0 mt-0.5" aria-hidden />
                <div className="space-y-1">
                  <h3 className="text-title font-semibold">{l.title}</h3>
                  <p className="text-body text-zinc-400">{l.text}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="trust" className="pb-14">
          <Card variant="emerald" className="flex flex-col sm:flex-row gap-4 items-start">
            <KeyRound className="w-8 h-8 text-knot-emerald shrink-0" aria-hidden />
            <div className="space-y-2">
              <h2 id="trust" className="text-title font-semibold">The server never reads your message</h2>
              <p className="text-body text-zinc-400">
                Your message is encrypted before it leaves your phone. The server never gets the key.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {["Encrypted in browser", "RLS-protected state", "Realtime room counter"].map((b) => (
                  <span key={b} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-knot-emerald/30 text-label text-knot-emerald">
                    <ShieldCheck className="w-4 h-4" aria-hidden /> {b}
                  </span>
                ))}
              </div>
            </div>
          </Card>
        </section>

        <section className="pb-20 text-center space-y-5">
          <h2 className="text-heading font-bold">Ready for the room?</h2>
          <p className="text-body text-zinc-400">No account. Set it up in under a minute.</p>
          <Link href="/create" className={getButtonClasses({ variant: "primary", size: "lg", className: "sm:w-auto sm:px-10" })}>
            Create a capsule <ArrowRight className="w-5 h-5" aria-hidden />
          </Link>
        </section>
      </main>
    </div>
  );
}
