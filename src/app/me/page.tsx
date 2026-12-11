"use client";

import React, { Suspense, useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ChainDisplay } from "@/components/ChainDisplay";
import { ConnectionGlobe } from "@/components/globe/ConnectionGlobe";
import { ProfileHeader } from "@/components/me/ProfileHeader";
import { PersonalQrCard } from "@/components/me/PersonalQrCard";
import { CountriesSection } from "@/components/me/CountriesSection";
import { QuickJoin } from "@/components/auth/QuickJoin";
import { QrCode } from "lucide-react";
import { Card, ErrorState, Skeleton, Tabs, Toast, useToast } from "@/components/ui";
import { FriendsList } from "@/components/me/FriendsList";
import { CapsulesTable } from "@/components/me/CapsulesTable";
import { useDashboard } from "@/hooks/useDashboard";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useProfile } from "@/hooks/useProfile";

function MeContent() {
  const searchParams = useSearchParams();
  const viaCode = searchParams.get("via");
  const { toastMessage, showToast } = useToast();
  const handleSaved = useCallback(() => showToast("Saved"), [showToast]);

  const {
    loading,
    signingIn,
    userId,
    isAnonymous,
    profile,
    countries,
    saving,
    error,
    viaResult,
    signInWithGoogle,
    signInAsGuest,
    signOut,
    saveProfile,
  } = useProfile(viaCode, handleSaved);

  const [tab, setTab] = useState<"profile" | "friends" | "messages">("profile");
  const dash = useDashboard(profile ? userId : null);
  const copyLink = useCallback(
    (url: string) => navigator.clipboard.writeText(url).then(() => showToast("Link copied"), () => showToast("Copy failed")),
    [showToast]
  );

  const personalUrl =
    typeof window !== "undefined" && profile
      ? `${window.location.origin}/u/${profile.code}`
      : "";

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-8 sm:py-12 space-y-6">
        {loading ? (
          <Card className="space-y-4 py-8" aria-busy="true">
            <p className="text-body text-zinc-400">Loading your profile…</p>
            <Skeleton className="w-24 h-24 rounded-full" />
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-5 w-64" />
          </Card>
        ) : !isSupabaseConfigured ? (
          <ErrorState message="Supabase is not configured in this environment." />
        ) : !userId || !profile ? (
          <QuickJoin
            signingIn={signingIn}
            error={error}
            onJoin={signInAsGuest}
            onGoogle={signInWithGoogle}
            header={
              <>
                <QrCode className="w-12 h-12 text-knot-emerald mx-auto" aria-hidden="true" />
                <h1 className="text-heading font-bold text-zinc-50">{viaCode ? "One step to see your connection" : "Create your personal QR"}</h1>
                <p className="text-body text-zinc-400">Enter your name to get your personal QR. To see a connection, scan someone's QR or let them scan yours.</p>
              </>
            }
          />
        ) : (
          <>
            {error && (
              <p role="alert" className="text-body text-rose-500">
                {error}
              </p>
            )}
            <Tabs
              label="Your space"
              value={tab}
              onChange={(t) => { setTab(t); if (t !== "profile") dash.reload(); }}
              tabs={[
                { id: "profile", label: "Me" },
                { id: "friends", label: "Friends", count: dash.friends?.length },
                { id: "messages", label: "Messages", count: dash.capsules?.length },
              ]}
            />
            {tab !== "profile" && dash.error && <ErrorState message={dash.error} onRetry={dash.reload} />}
            {tab === "friends" && !dash.error && <FriendsList friends={dash.friends} />}
            {tab === "messages" && !dash.error && <CapsulesTable capsules={dash.capsules} onCopy={copyLink} />}
            {tab === "profile" && (<>
            <ProfileHeader
              profile={profile}
              isAnonymous={isAnonymous}
              signingIn={signingIn}
              saving={saving}
              onGoogleSignIn={signInWithGoogle}
              onSignOut={signOut}
              onSaveProfile={saveProfile}
            />
            {viaResult && (viaResult.chain?.length ? (
              <ConnectionGlobe degrees={viaResult.degrees} chain={viaResult.chain} />
            ) : (
              <ChainDisplay degrees={viaResult.degrees} chain={viaResult.chain} />
            ))}
            <PersonalQrCard
              url={personalUrl}
              displayName={profile.display_name}
              onToast={showToast}
            />
            <CountriesSection profile={profile} countries={countries} />
            </>)}
          </>
        )}
      </main>

      <Toast message={toastMessage} />
    </div>
  );
}

export default function MePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 flex flex-col">
          <Navbar />
          <main className="flex-1 w-full max-w-xl mx-auto px-4 py-8 sm:py-12">
            <Card className="space-y-4 py-8">
              <Skeleton className="w-24 h-24 rounded-full" />
              <Skeleton className="h-7 w-48" />
            </Card>
          </main>
        </div>
      }
    >
      <MeContent />
    </Suspense>
  );
}
