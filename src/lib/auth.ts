import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";

/** Google sign-in. A guest upgrades in place (same id, friends kept); otherwise a normal OAuth sign-in. */
export async function startGoogleSignIn(): Promise<void> {
  const supabase = getSupabase();
  const redirectTo = window.location.href.split("#")[0];
  const { data } = await supabase.auth.getUser();

  if (data.user?.is_anonymous) {
    const { error } = await supabase.auth.linkIdentity({ provider: "google", options: { redirectTo } });
    if (!error) return;
    // Google account already used by another user, or manual linking disabled: plain sign-in.
  }

  const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  if (error) throw new Error(friendlyAuthError(error.message));
}

export function friendlyAuthError(message: string): string {
  if (/provider is not enabled|unsupported provider/i.test(message)) {
    return "Google sign-in is not available right now. Continue as guest.";
  }
  return message;
}

/** Copies the Google photo and name into the profile once, after Google sign-in or linking. */
export async function syncGoogleProfile(user: User, profile: { avatar_url?: string | null; display_name: string } | null) {
  if (!profile || profile.avatar_url) return null;
  const identity = user.identities?.find((i) => i.provider === "google")?.identity_data ?? {};
  const meta = { ...identity, ...user.user_metadata } as Record<string, unknown>;
  const avatar = (meta.avatar_url ?? meta.picture) as string | undefined;
  if (!avatar) return null;
  const name = (meta.full_name ?? meta.name) as string | undefined;
  const values: Record<string, string> = { avatar_url: avatar };
  if (name && /^(Builder|Guest)/i.test(profile.display_name)) values.display_name = name.slice(0, 40);
  const { data } = await getSupabase().from("profiles").update(values).eq("id", user.id).select("*").single();
  return data;
}
