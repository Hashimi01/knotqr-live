"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { decryptMessage, extractKeyFromHash } from "@/lib/crypto";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { getDeviceId } from "@/lib/utils";

export type CapsuleViewState =
  | "loading"
  | "locked"
  | "once_ready"
  | "open"
  | "burned"
  | "missing"
  | "missing_key"
  | "error";

interface CounterRow {
  id: string;
  lock_type?: string | null;
  require_crowd?: boolean | null;
  require_time?: boolean | null;
  require_once?: boolean | null;
  live_presence?: boolean | null;
  scans?: number | null;
  target?: number | null;
  unlock_at?: string | null;
  opened?: boolean | null;
  burned?: boolean | null;
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "00:00";
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function sendLeaveBeacon(capsuleId: string, deviceId: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return;
  try {
    fetch(`${url}/rest/v1/rpc/leave_capsule`, {
      method: "POST",
      keepalive: true,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_id: capsuleId, p_device: deviceId }),
    }).catch(() => {});
  } catch {
    // Ignore unload transport failures
  }
}

export function useCapsule(id: string, isShowMode: boolean) {
  const [state, setState] = useState<CapsuleViewState>("loading");
  const [requireCrowd, setRequireCrowd] = useState(false);
  const [requireTime, setRequireTime] = useState(false);
  const [requireOnce, setRequireOnce] = useState(false);
  const [livePresence, setLivePresence] = useState(false);

  const [scans, setScans] = useState(0);
  const [target, setTarget] = useState(0);
  const [unlockAtMs, setUnlockAtMs] = useState<number | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [countdown, setCountdown] = useState("00:00");
  const [plaintext, setPlaintext] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanUrlForQr, setScanUrlForQr] = useState("");
  const [revealing, setRevealing] = useState(false);
  const [relockedNotice, setRelockedNotice] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const keyRef = useRef<string | null>(null);
  const statusRef = useRef<CapsuleViewState>(state);
  statusRef.current = state;

  const lockState = useCallback((relocked: boolean) => {
    setPlaintext(null);
    if (relocked) setRelockedNotice(true);
    setState("locked");
  }, []);

  const tryDecrypt = useCallback(async (ciphertext: string, iv: string) => {
    const key = keyRef.current || extractKeyFromHash(window.location.hash);
    if (!key) {
      setPlaintext(null);
      setState("missing_key");
      return;
    }
    try {
      const text = await decryptMessage(ciphertext, iv, key);
      setPlaintext(text);
      setRelockedNotice(false);
      setState("open");
    } catch {
      setPlaintext(null);
      setState("error");
      setErrorMsg("Could not decrypt this message. The link key may be invalid.");
    }
  }, []);

  const peekAndOpen = useCallback(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase.rpc("peek_capsule", { p_id: id });
    if (error || !data) return false;
    if (data.status === "burned") {
      setPlaintext(null);
      setState("burned");
      return false;
    }
    if (data.status === "open" && data.ciphertext) {
      await tryDecrypt(data.ciphertext, data.iv);
      return true;
    }
    return false;
  }, [id, tryDecrypt]);

  const applyServerOffset = useCallback((serverNow?: string | null) => {
    if (!serverNow) return;
    setServerOffsetMs(new Date(serverNow).getTime() - Date.now());
  }, []);

  // Initial load & scan registration
  useEffect(() => {
    let cancelled = false;
    const key = extractKeyFromHash(window.location.hash);
    keyRef.current = key;

    const url = new URL(window.location.href);
    url.searchParams.delete("show");
    setScanUrlForQr(url.toString());

    if (!key) {
      setState("missing_key");
      return;
    }

    if (!isSupabaseConfigured) {
      setState("error");
      setErrorMsg("Supabase is not configured in this environment.");
      return;
    }

    async function init() {
      setState("loading");
      const supabase = getSupabase();
      const { data: counterData, error: cErr } = await supabase
        .from("capsule_counters")
        .select("*")
        .eq("id", id)
        .single();

      if (cancelled) return;
      const counter = counterData as CounterRow | null;
      if (cErr || !counter) {
        setState("missing");
        return;
      }

      const rCrowd = Boolean(counter.require_crowd ?? counter.lock_type === "crowd");
      const rTime = Boolean(counter.require_time ?? counter.lock_type === "time");
      const rOnce = Boolean(counter.require_once ?? counter.lock_type === "once");
      const rLive = Boolean(counter.live_presence);

      setRequireCrowd(rCrowd);
      setRequireTime(rTime);
      setRequireOnce(rOnce);
      setLivePresence(rLive);
      setScans(counter.scans ?? 0);
      setTarget(counter.target ?? 0);
      if (counter.unlock_at) {
        setUnlockAtMs(new Date(counter.unlock_at).getTime());
      }

      if (counter.burned) {
        setState("burned");
        return;
      }

      // Stage view only displays status and never counts as a phone scan.
      if (isShowMode) {
        if (counter.opened && !rOnce) {
          const opened = await peekAndOpen();
          if (opened || cancelled) return;
        }
        setState("locked");
        return;
      }

      const deviceId = getDeviceId();

      // Burn-on-read capsules must wait for an explicit "Reveal once" tap.
      if (rOnce && !rCrowd && !rTime) {
        setState(counter.opened ? "burned" : "once_ready");
        return;
      }

      if (rOnce) {
        if (rCrowd && (counter.scans ?? 0) < (counter.target ?? 0)) {
          const { data: res } = await supabase.rpc("scan_capsule", {
            p_id: id,
            p_device: deviceId,
          });
          if (cancelled) return;
          if (res?.status === "locked") {
            setScans(res.scans ?? 0);
            applyServerOffset(res.server_now);
            setState("locked");
            return;
          }
        }
        const timeReady =
          !rTime ||
          (counter.unlock_at !== null &&
            counter.unlock_at !== undefined &&
            Date.now() >= new Date(counter.unlock_at).getTime());
        const crowdReady = !rCrowd || (counter.scans ?? 0) >= (counter.target ?? 0);
        setState(timeReady && crowdReady ? "once_ready" : "locked");
        return;
      }

      const { data: res, error: scanErr } = await supabase.rpc("scan_capsule", {
        p_id: id,
        p_device: deviceId,
      });
      if (cancelled) return;

      if (scanErr || !res) {
        setState("error");
        setErrorMsg(scanErr?.message ?? "Failed to reach capsule.");
        return;
      }
      if (res.status === "missing") {
        setState("missing");
        return;
      }
      if (res.status === "burned") {
        setState("burned");
        return;
      }
      if (res.status === "open") {
        if (typeof res.scans === "number") setScans(res.scans);
        await tryDecrypt(res.ciphertext, res.iv);
        return;
      }
      if (res.status === "locked") {
        if (typeof res.scans === "number") setScans(res.scans);
        if (typeof res.target === "number") setTarget(res.target);
        if (res.unlock_at) setUnlockAtMs(new Date(res.unlock_at).getTime());
        applyServerOffset(res.server_now);
        setState("locked");
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [id, isShowMode, loadAttempt, peekAndOpen, tryDecrypt, applyServerOffset]);

  const isActiveState =
    state === "locked" ||
    state === "once_ready" ||
    (state === "open" && livePresence);

  // Realtime ONLY on projector stage view (?show=1)
  useEffect(() => {
    if (!isShowMode || !isActiveState || !isSupabaseConfigured) return;
    const supabase = getSupabase();
    const channel = supabase
      .channel(`stage-capsule-${id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "capsule_counters",
          filter: `id=eq.${id}`,
        },
        async (payload) => {
          const row = payload.new as CounterRow;
          if (typeof row.scans === "number") setScans(row.scans);
          if (row.burned) {
            setPlaintext(null);
            setState("burned");
            return;
          }
          if (row.opened) {
            if (requireOnce) {
              setState("once_ready");
            } else {
              await peekAndOpen();
            }
          } else if (livePresence && !requireOnce) {
            lockState(statusRef.current === "open");
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, isShowMode, isActiveState, livePresence, requireOnce, peekAndOpen, lockState]);

  // Phones poll capsule_counters every 2s instead of holding a Realtime channel
  useEffect(() => {
    if (isShowMode || !isActiveState || !isSupabaseConfigured) return;
    const supabase = getSupabase();

    const syncCounters = async () => {
      const { data: rowData } = await supabase
        .from("capsule_counters")
        .select("scans, opened, burned")
        .eq("id", id)
        .single();

      const row = rowData as Pick<CounterRow, "scans" | "opened" | "burned"> | null;
      if (!row) return;

      if (typeof row.scans === "number") setScans(row.scans);
      if (row.burned) {
        if (!(requireOnce && statusRef.current === "open")) {
          setPlaintext(null);
          setState("burned");
        }
        return;
      }

      if (row.opened) {
        if (requireOnce) {
          if (statusRef.current !== "open") setState("once_ready");
        } else if (statusRef.current !== "open") {
          await peekAndOpen();
        }
        return;
      }

      if (
        !row.opened &&
        statusRef.current === "locked" &&
        requireTime &&
        unlockAtMs !== null &&
        Date.now() + serverOffsetMs >= unlockAtMs
      ) {
        if (requireOnce) {
          if (!requireCrowd || (row.scans ?? scans) >= target) {
            setState("once_ready");
          }
        } else {
          await peekAndOpen();
        }
        return;
      }

      if (!row.opened && livePresence && !requireOnce && statusRef.current === "open") {
        lockState(true);
      }
    };

    const timer = window.setInterval(syncCounters, 2000);
    return () => window.clearInterval(timer);
  }, [
    id,
    isShowMode,
    isActiveState,
    livePresence,
    requireCrowd,
    requireTime,
    requireOnce,
    scans,
    target,
    unlockAtMs,
    serverOffsetMs,
    peekAndOpen,
    lockState,
  ]);

  // Phone live presence: 5s heartbeat + pagehide / visibilitychange=hidden leave_capsule
  useEffect(() => {
    if (isShowMode || !livePresence || !isActiveState || !isSupabaseConfigured) {
      return;
    }

    const supabase = getSupabase();
    const deviceId = getDeviceId();

    const sendHeartbeat = async () => {
      const { data: hb } = await supabase.rpc("heartbeat_capsule", {
        p_id: id,
        p_device: deviceId,
      });
      if (!hb) return;
      if (typeof hb.scans === "number") setScans(hb.scans);
      if (!hb.opened && !requireOnce && statusRef.current === "open") {
        lockState(true);
      } else if (hb.opened && statusRef.current === "locked") {
        if (requireOnce) {
          setState("once_ready");
        } else {
          await peekAndOpen();
        }
      }
    };

    const hbTimer = window.setInterval(sendHeartbeat, 5000);

    const handlePageHide = () => sendLeaveBeacon(id, deviceId);
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        sendLeaveBeacon(id, deviceId);
      } else if (document.visibilityState === "visible") {
        void sendHeartbeat();
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(hbTimer);
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibility);
      sendLeaveBeacon(id, deviceId);
    };
  }, [id, isShowMode, livePresence, isActiveState, requireOnce, peekAndOpen, lockState]);

  // Countdown ticker synchronized with server_now
  useEffect(() => {
    if (!requireTime || unlockAtMs === null) return;
    const tick = () => {
      setCountdown(formatCountdown(unlockAtMs - (Date.now() + serverOffsetMs)));
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [requireTime, unlockAtMs, serverOffsetMs]);

  const revealOnce = useCallback(async () => {
    setRevealing(true);
    try {
      const supabase = getSupabase();
      const deviceId = getDeviceId();
      const { data: res, error } = await supabase.rpc("scan_capsule", {
        p_id: id,
        p_device: deviceId,
      });
      if (error || !res) {
        setState("error");
        setErrorMsg(error?.message ?? "Failed to reveal message.");
        return;
      }
      if (res.status === "burned") {
        setState("burned");
        return;
      }
      if (res.status === "locked") {
        setScans(res.scans ?? 0);
        setState("locked");
        return;
      }
      if (res.status === "open") {
        await tryDecrypt(res.ciphertext, res.iv);
      }
    } finally {
      setRevealing(false);
    }
  }, [id, tryDecrypt]);

  const retry = useCallback(() => {
    setErrorMsg(null);
    setLoadAttempt((n) => n + 1);
  }, []);

  const crowdSatisfied = !requireCrowd || scans >= target;
  const timeSatisfied =
    !requireTime ||
    (unlockAtMs !== null && Date.now() + serverOffsetMs >= unlockAtMs);

  return {
    state,
    requireCrowd,
    requireTime,
    requireOnce,
    livePresence,
    scans,
    target,
    countdown,
    crowdSatisfied,
    timeSatisfied,
    plaintext,
    errorMsg,
    scanUrlForQr,
    revealing,
    relockedNotice,
    revealOnce,
    retry,
  };
}
