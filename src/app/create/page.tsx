"use client";

import { buildSteps, formatOpenTime } from "@/lib/capsuleSteps";
import React, { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { CreateCapsuleForm, MAX_MESSAGE_LENGTH } from "@/components/create/CreateCapsuleForm";
import { CapsuleResultCard } from "@/components/create/CapsuleResultCard";
import { Toast, useToast } from "@/components/ui";
import { encryptMessage } from "@/lib/crypto";
import { saveCapsuleLink } from "@/lib/myCapsules";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export default function HomePage() {
  const [message, setMessage] = useState("");
  const [requireCrowd, setRequireCrowd] = useState(true);
  const [crowdTarget, setCrowdTarget] = useState(3);
  const [livePresence, setLivePresence] = useState(true);
  const [requireTime, setRequireTime] = useState(false);
  const [unlockAtIso, setUnlockAtIso] = useState("");
  const [requireOnce, setRequireOnce] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [stageUrl, setStageUrl] = useState<string | null>(null);
  const [myCode, setMyCode] = useState<string | null>(null);
  const { toastMessage, showToast } = useToast();

  useEffect(() => {
    setUnlockAtIso(new Date(Date.now() + 15 * 60_000).toISOString());

    if (!isSupabaseConfigured) return;
    const supabase = getSupabase();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("code")
        .eq("id", data.user.id)
        .single();
      if (profile?.code) setMyCode(profile.code);
    });
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmed = message.trim();
    if (!trimmed || message.length > MAX_MESSAGE_LENGTH) return;
    if (!requireCrowd && !requireTime && !requireOnce) return;

    if (!isSupabaseConfigured) {
      setError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    setLoading(true);
    try {
      const { ciphertext, iv, key } = await encryptMessage(trimmed);
      const supabase = getSupabase();

      const { data: id, error: rpcError } = await supabase.rpc(
        "create_capsule_v2",
        {
          p_ciphertext: ciphertext,
          p_iv: iv,
          p_require_crowd: requireCrowd,
          p_target: requireCrowd ? crowdTarget : null,
          p_require_time: requireTime,
          p_unlock_at: requireTime ? new Date(unlockAtIso).toISOString() : null,
          p_require_once: requireOnce,
          p_live_presence: requireCrowd ? livePresence : false,
        }
      );

      if (rpcError) throw rpcError;

      const origin = window.location.origin;
      const viaQuery = myCode ? `?via=${encodeURIComponent(myCode)}` : "";
      const showQuery = myCode
        ? `?show=1&via=${encodeURIComponent(myCode)}`
        : "?show=1";

      const url = `${origin}/c/${id}${viaQuery}#k=${key}`;
      const stageUrl = `${origin}/c/${id}${showQuery}#k=${key}`;
      saveCapsuleLink({ id: String(id), url, stageUrl });
      setCreatedUrl(url);
      setStageUrl(stageUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create capsule.");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setCreatedUrl(null);
    setStageUrl(null);
    setMessage("");
    setError(null);
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-8 sm:py-12 space-y-6">
        <header className="space-y-2">
          <h1 className="text-heading sm:text-display font-bold tracking-tight text-zinc-50">
            Lock a message
          </h1>
          <p className="text-body text-zinc-400">
            It stays encrypted until everyone meets your unlock rules.
          </p>
        </header>

        {!createdUrl ? (
          <CreateCapsuleForm
            message={message}
            onMessageChange={setMessage}
            requireCrowd={requireCrowd}
            onRequireCrowdChange={setRequireCrowd}
            crowdTarget={crowdTarget}
            onCrowdTargetChange={setCrowdTarget}
            livePresence={livePresence}
            onLivePresenceChange={setLivePresence}
            requireTime={requireTime}
            onRequireTimeChange={setRequireTime}
            unlockAtIso={unlockAtIso}
            onUnlockAtIsoChange={setUnlockAtIso}
            requireOnce={requireOnce}
            onRequireOnceChange={setRequireOnce}
            loading={loading}
            error={error}
            onSubmit={handleCreate}
          />
        ) : (
          <CapsuleResultCard
            url={createdUrl}
            stageUrl={stageUrl!}
            onReset={handleReset}
            onCopied={() => showToast("Link copied")}
            conditions={[
              ...(requireCrowd ? [`Needs ${crowdTarget} scan${crowdTarget === 1 ? "" : "s"}${livePresence ? " · live" : ""}`] : []),
              ...(requireTime && unlockAtIso ? [`Opens at ${formatOpenTime(unlockAtIso)}`] : []),
              ...(requireOnce ? ["Read once"] : []),
            ]}
            steps={buildSteps({
              crowd: requireCrowd ? crowdTarget : null,
              time: requireTime && unlockAtIso ? formatOpenTime(unlockAtIso) : null,
              readOnce: requireOnce,
            })}
          />
        )}
      </main>

      <Toast message={toastMessage} />
    </div>
  );
}
