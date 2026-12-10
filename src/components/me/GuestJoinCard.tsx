"use client";

import React from "react";
import { LogIn, QrCode } from "lucide-react";
import { Button, Card } from "@/components/ui";

export interface GuestJoinCardProps {
  signingIn: boolean;
  error: string | null;
  onGoogleJoin: () => void;
  onGuestJoin: () => void;
}

export function GuestJoinCard({
  signingIn,
  error,
  onGoogleJoin,
  onGuestJoin,
}: GuestJoinCardProps) {
  return (
    <Card className="text-center py-8 px-6 space-y-5">
      <QrCode
        className="w-12 h-12 text-knot-emerald mx-auto"
        aria-hidden="true"
      />
      <div className="space-y-2">
        <h1 className="text-heading font-bold text-zinc-50">My Knot</h1>
        <p className="text-body text-zinc-400">
          Get your personal QR and map your connections across countries.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-body text-rose-500">
          {error}
        </p>
      )}
      <div className="space-y-3">
        <Button
          variant="primary"
          size="lg"
          loading={signingIn}
          onClick={onGoogleJoin}
          iconLeft={<LogIn aria-hidden="true" />}
        >
          Sign in with Google to use your photo
        </Button>
        <Button
          variant="secondary"
          size="lg"
          loading={signingIn}
          onClick={onGuestJoin}
          iconLeft={<LogIn aria-hidden="true" />}
        >
          Continue as guest
        </Button>
      </div>
    </Card>
  );
}
