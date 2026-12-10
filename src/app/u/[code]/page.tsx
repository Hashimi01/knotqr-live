"use client";

import React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, LogIn, QrCode } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ChainDisplay } from "@/components/ChainDisplay";
import { ConnectionGlobe } from "@/components/globe/ConnectionGlobe";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ErrorState,
  Skeleton,
  getButtonClasses,
} from "@/components/ui";
import { useConnectPerson } from "@/hooks/useConnectPerson";
import { countryToFlag } from "@/lib/utils";

export default function ConnectPersonPage() {
  const params = useParams<{ code: string }>();
  const code = params.code;

  const {
    loading,
    signingIn,
    needsAuth,
    target,
    status,
    degrees,
    chain,
    errorMsg,
    joinAsGuest,
    joinWithGoogle,
    retry,
  } = useConnectPerson(code);


  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-8 sm:py-12 space-y-6">
        {loading ? (
          <Card className="space-y-4 py-8" aria-busy="true">
            <Skeleton className="w-16 h-16 rounded-full mx-auto" />
            <Skeleton className="h-7 w-48 mx-auto" />
            <Skeleton className="h-40 w-full" />
          </Card>
        ) : status === "missing" || status === "error" ? (
          <ErrorState
            title={status === "missing" ? "Person not found" : "Could not connect"}
            message={
              status === "missing"
                ? `No profile matches code "${code}".`
                : errorMsg || "Something went wrong while linking."
            }
            onRetry={status === "error" ? retry : undefined}
            action={
              <Link
                href="/me"
                className={getButtonClasses({ variant: "primary", size: "md" })}
              >
                Go to My Knot
              </Link>
            }
          />
        ) : needsAuth && target ? (
          <Card className="text-center py-8 px-6 space-y-6">
            <Avatar
              name={target.display_name}
              avatarUrl={target.avatar_url}
              size="xl"
              highlighted
              className="mx-auto"
            />
            <div className="space-y-2">
              <h1 className="text-heading font-bold text-zinc-50">
                Connect with {target.display_name}
              </h1>
              <p className="text-body text-zinc-400">
                <span aria-hidden="true">{countryToFlag(target.country)}</span>{" "}
                {target.city || target.country} · Join in one tap to see how
                you&apos;re connected.
              </p>
            </div>
            {errorMsg && (
              <p role="alert" className="text-body text-rose-500">
                {errorMsg}
              </p>
            )}
            <div className="space-y-3">
              <Button
                variant="primary"
                size="lg"
                loading={signingIn}
                onClick={joinWithGoogle}
                iconLeft={<LogIn aria-hidden="true" />}
              >
                Sign in with Google
              </Button>
              <Button
                variant="secondary"
                size="lg"
                loading={signingIn}
                onClick={joinAsGuest}
                iconLeft={<LogIn aria-hidden="true" />}
              >
                Join as guest
              </Button>
            </div>
          </Card>
        ) : status === "self" ? (
          <Card className="text-center py-10 px-6 flex flex-col items-center gap-4">
            <QrCode className="w-12 h-12 text-knot-emerald" aria-hidden="true" />
            <h1 className="text-heading font-bold text-zinc-50">
              That&apos;s your own QR
            </h1>
            <p className="text-body text-zinc-400">
              Share it with someone nearby to forge a connection.
            </p>
            <Link
              href="/me"
              className={getButtonClasses({ variant: "primary", size: "md" })}
            >
              <span>View My Knot</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </Link>
          </Card>
        ) : status === "linked" ? (
          <div className="space-y-5">
            {target && (
              <Card className="flex items-center gap-4">
                <Avatar
                  name={target.display_name}
                  avatarUrl={target.avatar_url}
                  size="lg"
                  highlighted
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <Badge variant="emerald">Connected</Badge>
                  <h1 className="text-title font-bold text-zinc-50 truncate">
                    {target.display_name}
                  </h1>
                  <p className="text-label text-zinc-400">
                    <span aria-hidden="true">{countryToFlag(target.country)}</span>{" "}
                    {target.city || target.country}
                  </p>
                </div>
              </Card>
            )}
            {chain && chain.length > 0 ? (
              <ConnectionGlobe degrees={degrees} chain={chain} />
            ) : (
              <ChainDisplay degrees={degrees} chain={chain} />
            )}
            <Link
              href="/me"
              className={getButtonClasses({ variant: "primary", size: "lg" })}
            >
              <span>View My Knot</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </Link>
          </div>
        ) : null}
      </main>
    </div>
  );
}
