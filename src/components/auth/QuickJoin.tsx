"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button, Card, Field, TextInput } from "@/components/ui";
import { rememberedName } from "@/lib/auth";

export interface QuickJoinProps {
  header: React.ReactNode;
  signingIn: boolean;
  error: string | null;
  onJoin: (name: string) => void;
  onGoogle: () => void;
}

/** Fastest path first: type a name, press Enter (anonymous Supabase user). Google is the optional second path. */
export function QuickJoin({ header, signingIn, error, onJoin, onGoogle }: QuickJoinProps) {
  const [name, setName] = useState("");
  useEffect(() => setName(rememberedName()), []);

  return (
    <Card className="py-8 px-6 space-y-6 animate-node-pop">
      <div className="text-center space-y-3">{header}</div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!signingIn) onJoin(name);
        }}
      >
        <Field label="Your name" htmlFor="quick-name" helper="No password, no account setup. Your name is only shown to people you connect with." error={error ?? undefined}>
          <TextInput
            id="quick-name"
            autoFocus
            autoComplete="given-name"
            enterKeyHint="go"
            maxLength={40}
            dir="auto"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Aicha"
            hasError={Boolean(error)}
          />
        </Field>
        <Button type="submit" variant="primary" size="lg" loading={signingIn} iconLeft={<ArrowRight className="w-5 h-5" aria-hidden />}>
          {name.trim() ? `Join as ${name.trim().split(/\s+/)[0]}` : "Join in one tap"}
        </Button>
      </form>

      <div className="flex items-center gap-3 text-label text-zinc-400" aria-hidden>
        <span className="h-px flex-1 bg-zinc-800" />or<span className="h-px flex-1 bg-zinc-800" />
      </div>

      <Button variant="secondary" size="lg" disabled={signingIn} onClick={onGoogle} iconLeft={<GoogleMark />}>
        Save my profile with Google
      </Button>
      <p className="text-label text-zinc-400 text-center">Keeps your friends on any device and adds your photo.</p>
    </Card>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden>
      <path fill="#4285F4" d="M22.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h6a5.1 5.1 0 0 1-2.2 3.4v2.8h3.6c2.1-1.9 3.2-4.8 3.2-8.1z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.4-2.7l-3.6-2.8c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2v2.9A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.7 14c-.2-.7-.4-1.4-.4-2s.1-1.3.4-2V7.1H2a11 11 0 0 0 0 9.8L5.7 14z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2 7.1L5.7 10c.9-2.6 3.4-4.6 6.3-4.6z" />
    </svg>
  );
}
