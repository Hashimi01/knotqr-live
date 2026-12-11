"use client";

import React, { useState } from "react";
import { ChevronDown, Clock, Flame, Lock, Users } from "lucide-react";
import {
  Button,
  Card,
  Field,
  Stepper,
  Switch,
  TextArea,
  TimeChips,
  ToggleCard,
} from "@/components/ui";

export const MAX_MESSAGE_LENGTH = 500;

export interface CreateCapsuleFormProps {
  message: string;
  onMessageChange: (value: string) => void;
  requireCrowd: boolean;
  onRequireCrowdChange: (checked: boolean) => void;
  crowdTarget: number;
  onCrowdTargetChange: (value: number) => void;
  livePresence: boolean;
  onLivePresenceChange: (checked: boolean) => void;
  requireTime: boolean;
  onRequireTimeChange: (checked: boolean) => void;
  unlockAtIso: string;
  onUnlockAtIsoChange: (iso: string) => void;
  requireOnce: boolean;
  onRequireOnceChange: (checked: boolean) => void;
  loading: boolean;
  error: string | null;
  onSubmit: (e: React.FormEvent) => void;
}

export function CreateCapsuleForm({
  message,
  onMessageChange,
  requireCrowd,
  onRequireCrowdChange,
  crowdTarget,
  onCrowdTargetChange,
  livePresence,
  onLivePresenceChange,
  requireTime,
  onRequireTimeChange,
  unlockAtIso,
  onUnlockAtIsoChange,
  requireOnce,
  onRequireOnceChange,
  loading,
  error,
  onSubmit,
}: CreateCapsuleFormProps) {
  const [showOptional, setShowOptional] = useState(requireTime || requireOnce);
  const optionalOpen = showOptional || requireTime || requireOnce;
  const trimmed = message.trim();
  const hasCondition = requireCrowd || requireTime || requireOnce;

  let disabledReason: string | null = null;
  if (!trimmed) {
    disabledReason = "Enter a message to lock.";
  } else if (message.length > MAX_MESSAGE_LENGTH) {
    disabledReason = `Keep the message within ${MAX_MESSAGE_LENGTH} characters.`;
  } else if (!hasCondition) {
    disabledReason = "Select at least one unlock condition above.";
  } else if (requireTime && !unlockAtIso) {
    disabledReason = "Choose an unlock time.";
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Card>
        <Field
          label="Secret message"
          htmlFor="capsule-message"
          helper="Encrypted in your browser. The key stays in the QR link."
          counter={{ current: message.length, max: MAX_MESSAGE_LENGTH }}
          error={
            message.length > MAX_MESSAGE_LENGTH
              ? `Maximum ${MAX_MESSAGE_LENGTH} characters`
              : undefined
          }
        >
          <TextArea
            id="capsule-message"
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder="Write something worth unlocking together..."
            hasError={message.length > MAX_MESSAGE_LENGTH}
          />
        </Field>
      </Card>

      <section aria-labelledby="unlock-when-heading" className="space-y-3">
        <h2
          id="unlock-when-heading"
          className="text-label font-medium text-zinc-400 uppercase tracking-wider"
        >
          Unlock when…
        </h2>
        <p className="text-body text-zinc-400 -mt-1">Example: it opens for everyone when 3 people have scanned it. Add a time or read-once lock if you like.</p>

        <ToggleCard
          icon={<Users aria-hidden="true" />}
          title="A crowd scans it (recommended)"
          description="Opens when enough people scan together"
          checked={requireCrowd}
          onChange={onRequireCrowdChange}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-body font-medium text-zinc-300">
                People needed
              </span>
              <Stepper
                value={crowdTarget}
                onChange={onCrowdTargetChange}
                min={2}
                max={500}
                label="People needed"
              />
          </div>
        </ToggleCard>

        <Button
          type="button"
          variant="ghost"
          size="md"
          onClick={() => setShowOptional((v) => !v)}
          aria-expanded={optionalOpen}
          aria-controls="optional-rules"

        >
          Add optional rules
          <ChevronDown className={optionalOpen ? "w-4 h-4 rotate-180 transition" : "w-4 h-4 transition"} aria-hidden="true" />
        </Button>

        <div id="optional-rules" hidden={!optionalOpen} className="space-y-3">
        {requireCrowd && (
          <Card>
            <Switch
              checked={livePresence}
              onChange={onLivePresenceChange}
              label="Re-lock if someone leaves"
              description="Devices must stay active on the page"
            />
          </Card>
        )}

        <ToggleCard
          icon={<Clock aria-hidden="true" />}
          title="Unlock at a specific time"
          description="Stays sealed until your chosen local time"
          checked={requireTime}
          onChange={onRequireTimeChange}
          accent="amber"
        >
          <TimeChips value={unlockAtIso} onChange={onUnlockAtIsoChange} />
        </ToggleCard>

        <ToggleCard
          icon={<Flame aria-hidden="true" />}
          title="Read once, then burn"
          description="Destroys the encrypted copy after one reveal"
          checked={requireOnce}
          onChange={onRequireOnceChange}
          accent="rose"
        >
          <p className="flex items-start gap-2.5 text-label text-rose-500 font-medium">
            <Flame className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Warning: after one person taps Reveal once, the ciphertext is
              permanently erased.
            </span>
          </p>
        </ToggleCard>
        </div>
      </section>

      {error && (
        <p role="alert" className="text-body text-rose-500 font-medium">
          {error}
        </p>
      )}

      <div className="space-y-2">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={loading}
          disabled={Boolean(disabledReason)}
          iconLeft={<Lock aria-hidden="true" />}
        >
          Lock message
        </Button>

        {disabledReason && (
          <p className="text-label text-zinc-400 text-center">
            {disabledReason}
          </p>
        )}
      </div>
    </form>
  );
}
