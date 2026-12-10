"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChainNode } from "@/components/ChainDisplay";
import type { UserProfile } from "@/components/me/ProfileHeader";
import type { CountryCount } from "@/components/me/CountriesSection";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { friendlyAuthError, startGoogleSignIn, syncGoogleProfile } from "@/lib/auth";

export function useProfile(
  viaCode: string | null,
  onSaved: () => void
) {
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [countries, setCountries] = useState<CountryCount[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viaResult, setViaResult] = useState<{
    degrees: number | null;
    chain: ChainNode[] | null;
  } | null>(null);

  const viaHandledRef = useRef(false);

  const loadUserData = useCallback(
    async (uid: string) => {
      const supabase = getSupabase();
      let prof: UserProfile | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", uid)
          .single();
        if (data) {
          prof = data as UserProfile;
          break;
        }
        await new Promise((r) => setTimeout(r, 250));
      }
      if (prof) {
        const { data: authData } = await supabase.auth.getUser();
        const synced = authData.user ? await syncGoogleProfile(authData.user, prof) : null;
        setProfile((synced as UserProfile | null) ?? prof);
      }

      if (viaCode && !viaHandledRef.current) {
        viaHandledRef.current = true;
        const { data: scanRes } = await supabase.rpc("scan_person", {
          p_code: viaCode,
        });
        if (scanRes?.status === "linked") {
          setViaResult({
            degrees: scanRes.degrees ?? null,
            chain: scanRes.chain ?? null,
          });
        }
      }

      const { data: countryData } = await supabase.rpc("my_countries");
      if (Array.isArray(countryData)) {
        setCountries(countryData as CountryCount[]);
      }
    },
    [viaCode]
  );

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    const supabase = getSupabase();
    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        setUserId(data.user.id);
        setIsAnonymous(Boolean(data.user.is_anonymous));
        await loadUserData(data.user.id);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        setUserId(session.user.id);
        setIsAnonymous(Boolean(session.user.is_anonymous));
        await loadUserData(session.user.id);
      } else {
        setUserId(null);
        setIsAnonymous(false);
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadUserData]);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    setSigningIn(true);
    try {
      await startGoogleSignIn();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
      setSigningIn(false);
    }
  }, []);

  const signInAsGuest = useCallback(async () => {
    setError(null);
    setSigningIn(true);
    try {
      const supabase = getSupabase();
      const { data, error: authErr } = await supabase.auth.signInAnonymously();
      if (authErr) throw authErr;
      if (data.user) {
        setUserId(data.user.id);
        setIsAnonymous(true);
        await loadUserData(data.user.id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? friendlyAuthError(err.message) : "Guest sign-in failed.");
    } finally {
      setSigningIn(false);
    }
  }, [loadUserData]);

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    await supabase.auth.signOut();
    setUserId(null);
    setProfile(null);
    setCountries([]);
    setViaResult(null);
  }, []);

  const saveProfile = useCallback(
    async (values: {
      display_name: string;
      country: string;
      city: string | null;
    }) => {
      if (!userId || !profile) return false;
      const previous = profile;
      setSaving(true);
      setError(null);
      setProfile({ ...profile, ...values });

      try {
        const supabase = getSupabase();
        const { data, error: updErr } = await supabase
          .from("profiles")
          .update(values)
          .eq("id", userId)
          .select("*")
          .single();
        if (updErr) throw updErr;
        if (data) setProfile(data as UserProfile);
        onSaved();
        return true;
      } catch (err: unknown) {
        setProfile(previous);
        setError(err instanceof Error ? err.message : "Failed to save profile.");
        return false;
      } finally {
        setSaving(false);
      }
    },
    [userId, profile, onSaved]
  );

  return {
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
  };
}
