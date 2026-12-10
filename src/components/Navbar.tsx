"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { QrCode, Users } from "lucide-react";

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="w-full border-b border-zinc-800 bg-zinc-950 sticky top-0 z-30">
      <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-zinc-50 font-semibold tracking-tight rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60"
        >
          <span className="w-9 h-9 rounded-md bg-knot-emerald/15 border border-knot-emerald/30 flex items-center justify-center text-knot-emerald">
            <QrCode className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="text-title font-bold">
            Knot<span className="text-knot-emerald">QR</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="flex items-center gap-2">
          <Link
            href="/create"
            className={`min-h-11 px-3.5 inline-flex items-center rounded-md text-body font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60 ${
              pathname === "/create"
                ? "bg-zinc-900 text-zinc-50 border border-zinc-800"
                : "text-zinc-400 hover:text-zinc-50 border border-transparent"
            }`}
          >
            Capsule
          </Link>
          <Link
            href="/me"
            className={`min-h-11 px-3.5 inline-flex items-center gap-2 rounded-md text-body font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-knot-emerald/60 ${
              pathname?.startsWith("/me") || pathname?.startsWith("/u")
                ? "bg-knot-emerald/15 text-knot-emerald border border-knot-emerald/40"
                : "text-zinc-400 hover:text-zinc-50 border border-transparent"
            }`}
          >
            <Users className="w-5 h-5" aria-hidden="true" />
            <span>My Knot</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
