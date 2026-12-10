"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

export interface Friend { display_name: string; country: string; city: string | null; avatar_url: string | null; code: string }

export interface MyCapsule {
  id: string;
  created_at: string;
  require_crowd: boolean;
  require_time: boolean;
  require_once: boolean;
  live_presence: boolean;
  scans: number;
  target: number | null;
  unlock_at: string | null;
  opened: boolean;
  burned: boolean;
}

export function useDashboard(userId: string | null) {
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [capsules, setCapsules] = useState<MyCapsule[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setError(null);
    const supabase = getSupabase();
    const [f, c] = await Promise.all([supabase.rpc("my_friends"), supabase.rpc("my_capsules")]);
    if (f.error || c.error) {
      setError("Could not load your dashboard.");
      return;
    }
    setFriends((f.data as Friend[]) ?? []);
    setCapsules((c.data as MyCapsule[]) ?? []);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  return { friends, capsules, error, reload: load };
}
