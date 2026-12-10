"use client";

import Link from "next/link";
import { ArrowRight, Clock, Flame, Globe2, KeyRound, QrCode, Radio, ScanLine, Users, Zap } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Card, getButtonClasses } from "@/components/ui";
import { DemoGlobe } from "@/components/landing/DemoGlobe";

const STEPS = [
  { icon: QrCode, title: "Write & lock", text: "Type a message. It is encrypted on your phone before it leaves it." },
  { icon: ScanLine, title: "Share one QR", text: "People scan it. No app, no sign-up. A live counter shows the room filling up." },
  { icon: Globe2, title: "See the knot", text: "Scan someone's personal code and a 3D globe shows how you are connected, hop by hop." },
];

const LOCKS = [
  { icon: Users, title: "Crowd", text: "Opens when 15 people have scanned. Every phone unlocks at the same second." },
  { icon: Clock, title: "Time", text: "Counts down to a moment you choose." },
  { icon: Flame, title: "Read once", text: "The first reader sees it, then it burns." },
  { icon: Radio, title: "Live presence", text: "If people leave, it locks again on every screen." },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4">
        <section className="pt-12 pb-10 sm:pt-20 text-center space-y-6 animate-node-pop">
          <p className="inline-flex items-center gap-2 h-9 px-3 rounded-full border border-zinc-800 text-label text-zinc-400">
            <Zap className="w-4 h-4 text-knot-emerald" aria-hidden /> Built with Supabase · Builder Day Nouakchott
          </p>
          <h1 className="text-display sm:text-hero font-bold tracking-tight leading-none">
            One QR.<br />
            <span className="text-knot-emerald">Secrets that wait for the room.</span>
          </h1>
          <p className="text-title text-zinc-400 max-w-xl mx-auto">
            Lock a message until enough people are here, and discover in seconds how you are connected to anyone in the world.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link href="/create" className={getButtonClasses({ variant: "primary", size: "lg", className: "sm:w-auto" })}>
              Try it now <ArrowRight className="w-5 h-5" aria-hidden />
            </Link>
            <Link href="/me" className={getButtonClasses({ variant: "secondary", size: "lg", className: "sm:w-auto" })}>
              Get my personal QR
            </Link>
          </div>
        </section>

        <section aria-labelledby="demo" className="pb-14 space-y-4">
          <h2 id="demo" className="text-heading font-bold text-center">Six people. Four countries. One chain.</h2>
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
                AES-256 encryption happens in the browser. The key lives only in the link, after the #, which browsers never send to a server.
                Supabase only stores ciphertext, counts scans and decides when the lock opens.
              </p>
            </div>
          </Card>
        </section>

        <section className="pb-20 text-center space-y-5">
          <h2 className="text-heading font-bold">Ready for the room?</h2>
          <Link href="/create" className={getButtonClasses({ variant: "primary", size: "lg", className: "sm:w-auto sm:px-10" })}>
            Create a capsule <ArrowRight className="w-5 h-5" aria-hidden />
          </Link>
        </section>
      </main>
    </div>
  );
}
