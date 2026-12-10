"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChainNode } from "@/components/ChainDisplay";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { startGoogleSignIn } from "@/lib/auth";

export interface TargetProfile {
  display_name: string;
  country: string;
  city: string | null;
  avatar_url: string | null;
}

export function useConnectPerson(code: string) {
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [target, setTarget] = useState<TargetProfile | null>(null);
  const [status, setStatus] = useState<
    "ready" | "linked" | "self" | "missing" | "error"
  >("ready");
  const [degrees, setDegrees] = useState<number | null>(null);
  const [chain, setChain] = useState<ChainNode[] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const scannedRef = useRef(false);

  const executeScan = useCallback(async () => {
    if (scannedRef.current) return;
    scannedRef.current = true;

    const supabase = getSupabase();
    const { data, error } = await supabase.rpc("scan_person", { p_code: code });
    if (error || !data) {
      setStatus("error");
      setErrorMsg(error?.message ?? "Failed to connect.");
      return;
    }
    if (data.status === "missing") {
      setStatus("missing");
      return;
    }
    if (data.status === "self") {
      setStatus("self");
      return;
    }
    if (data.status === "linked") {
      setDegrees(data.degrees ?? null);
      setChain(data.chain ?? null);
      setStatus("linked");
    }
  }, [code]);

  const loadPage = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setStatus("error");
      setErrorMsg("Supabase is not configured in this environment.");
      setLoading(false);
      return;
    }

    setLoading(true);
    const supabase = getSupabase();
    const { data: prof } = await supabase
      .from("profiles")
      .select("display_name, country, city, avatar_url")
      .eq("code", code)
      .single();

    if (!prof) {
      setStatus("missing");
      setLoading(false);
      return;
    }
    setTarget(prof as TargetProfile);

    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      setNeedsAuth(true);
      setLoading(false);
      return;
    }

    await executeScan();
    setLoading(false);
  }, [code, executeScan]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const joinAsGuest = useCallback(async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      if (data.user) {
        setNeedsAuth(false);
        await executeScan();
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setSigningIn(false);
    }
  }, [executeScan]);

  const joinWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await startGoogleSignIn();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Google sign-in failed.");
      setSigningIn(false);
    }
  }, []);

  const retry = useCallback(() => {
    scannedRef.current = false;
    loadPage();
  }, [loadPage]);

  return {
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
  };
}
