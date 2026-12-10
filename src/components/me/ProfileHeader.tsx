"use client";

import React, { useEffect, useState } from "react";
import { LogIn, LogOut, MapPin, UserPen } from "lucide-react";
import { Avatar, Button, Card, Field, Select, TextInput } from "@/components/ui";
import { COUNTRIES, countryToFlag } from "@/lib/utils";

export interface UserProfile {
  id: string;
  display_name: string;
  country: string;
  city: string | null;
  code: string;
  avatar_url: string | null;
}

export interface ProfileHeaderProps {
  profile: UserProfile;
  isAnonymous: boolean;
  signingIn: boolean;
  saving: boolean;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onSaveProfile: (values: {
    display_name: string;
    country: string;
    city: string | null;
  }) => Promise<boolean>;
}

export function ProfileHeader({
  profile,
  isAnonymous,
  signingIn,
  saving,
  onGoogleSignIn,
  onSignOut,
  onSaveProfile,
}: ProfileHeaderProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.display_name);
  const [country, setCountry] = useState(profile.country);
  const [city, setCity] = useState(profile.city ?? "");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setName(profile.display_name);
    setCountry(profile.country);
    setCity(profile.city ?? "");
  }, [profile]);

  const countryName =
    COUNTRIES.find((c) => c.code === profile.country)?.name ?? profile.country;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError("Name is required.");
      return;
    }
    setValidationError(null);
    const ok = await onSaveProfile({
      display_name: trimmedName.slice(0, 40),
      country,
      city: city.trim() || null,
    });
    if (ok) setEditing(false);
  };

  return (
    <Card className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <Avatar
          name={profile.display_name}
          avatarUrl={isAnonymous ? null : profile.avatar_url}
          size="xl"
          highlighted
        />

        <div className="flex-1 min-w-0 space-y-1.5">
          <h1 className="text-heading font-bold text-zinc-50 truncate">
            {profile.display_name}
          </h1>

          <p className="flex items-center gap-2 text-body text-zinc-300">
            <span aria-hidden="true">{countryToFlag(profile.country)}</span>
            <MapPin className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {profile.city ? `${profile.city}, ${countryName}` : countryName}
            </span>
          </p>

          <p className="text-label text-zinc-400">
            {isAnonymous
              ? "Guest profile with initials"
              : "Photo from your Google account"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:self-start">
          <Button
            variant="secondary"
            size="md"
            onClick={() => setEditing((v) => !v)}
            iconLeft={<UserPen aria-hidden="true" />}
          >
            Edit profile
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={onSignOut}
            aria-label="Sign out"
            iconLeft={<LogOut aria-hidden="true" />}
          >
            Sign out
          </Button>
        </div>
      </div>

      {isAnonymous && (
        <div className="pt-2 border-t border-zinc-800">
          <Button
            variant="secondary"
            size="md"
            loading={signingIn}
            onClick={onGoogleSignIn}
            className="w-full sm:w-auto"
            iconLeft={<LogIn aria-hidden="true" />}
          >
            Sign in with Google to use your photo
          </Button>
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSubmit}
          className="pt-5 border-t border-zinc-800 space-y-4"
        >
          <Field
            label="Display name"
            htmlFor="profile-name"
            counter={{ current: name.length, max: 40 }}
            error={validationError ?? undefined}
          >
            <TextInput
              id="profile-name"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              hasError={Boolean(validationError)}
            />
          </Field>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Country" htmlFor="profile-country">
              <Select
                id="profile-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </Field>

            <Field label="City" htmlFor="profile-city" helper="Optional">
              <TextInput
                id="profile-city"
                maxLength={60}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Nouakchott"
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button type="submit" variant="primary" size="md" loading={saving}>
              Save profile
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => {
                setEditing(false);
                setName(profile.display_name);
                setCountry(profile.country);
                setCity(profile.city ?? "");
                setValidationError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
