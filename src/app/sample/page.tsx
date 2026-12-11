"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, LockOpen, RotateCcw, Users } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Badge, Button, Card, getButtonClasses } from "@/components/ui";

const TARGET = 3;

export default function SamplePage() {
  const [count, setCount] = useState(0);
  const [run, setRun] = useState(0);
  const open = count >= TARGET;

  useEffect(() => {
    setCount(0);
    const id = setInterval(() => setCount((c) => (c >= TARGET ? c : c + 1)), 1200);
    return () => clearInterval(id);
  }, [run]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-md mx-auto px-4 py-10 space-y-6">
        <div className="text-center space-y-2">
          <Badge variant="amber">Demo · simulated scans</Badge>
          <h1 className="text-heading font-bold">This is what the room sees</h1>
          <p className="text-body text-zinc-400">A capsule that needs {TARGET} people. Each tick is a new phone scanning the QR.</p>
          <p className="text-body text-zinc-300">Watch the counter fill automatically — no scanning needed.</p>
        </div>

        <Card variant={open ? "emerald" : "default"} className="text-center space-y-5" aria-live="polite">
          <div className="mx-auto w-16 h-16 rounded-full bg-zinc-900 inline-flex items-center justify-center">
            {open ? <LockOpen className="w-8 h-8 text-knot-emerald animate-node-pop" aria-hidden /> : <Lock className="w-8 h-8 text-zinc-400" aria-hidden />}
          </div>
          <p className="text-display font-bold tabular-nums">
            {Math.min(count, TARGET)} <span className="text-zinc-500">/ {TARGET}</span>
          </p>
          <p className="inline-flex items-center gap-2 text-label text-zinc-400"><Users className="w-4 h-4" aria-hidden /> people here</p>
          <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-knot-emerald transition-all duration-700" style={{ width: `${(Math.min(count, TARGET) / TARGET) * 100}%` }} />
          </div>
          {open ? (
            <div className="space-y-2 animate-node-pop">
            <p className="text-title font-semibold">“Welcome, team. The Wi-Fi password is on the back of your badge.”</p>
            <p className="text-label text-knot-emerald">Demo complete — this is what every phone sees when the lock opens.</p>
            </div>
          ) : (
            <p className="text-body text-zinc-400">Waiting for {TARGET - count} more…</p>
          )}
        </Card>

        <div className="flex flex-col gap-3">
          <Link href="/create" className={getButtonClasses({ variant: open ? "primary" : "secondary", size: "lg" })}>Create your own</Link>
          {open && (
            <Link href="/globe-demo" className={getButtonClasses({ variant: "secondary", size: "lg" })}>Try the 3D globe demo</Link>
          )}
          <Button variant="ghost" size="md" onClick={() => setRun((r) => r + 1)} iconLeft={<RotateCcw className="w-4 h-4" />}>Replay demo</Button>
        </div>
      </main>
    </div>
  );
}