// Builds the "what happens next" steps shown after a capsule is created,
// from whichever unlock rules are active. Pure, so it can be checked for all
// rule combinations without a browser.

export interface CapsuleRules {
  /** Number of people needed, or null when there is no crowd rule. */
  crowd: number | null;
  /** Opening time already formatted for the reader (e.g. "20:30"), or null. */
  time: string | null;
  readOnce: boolean;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function buildSteps({ crowd, time, readOnce }: CapsuleRules): string[] {
  const steps: string[] = [];

  steps.push(
    crowd !== null
      ? `Ask ${crowd} ${crowd === 1 ? "phone" : "phones"} to scan this QR.`
      : "Share this QR or link."
  );

  if (crowd !== null) steps.push("Watch the live counter climb.");

  const lead: string[] = [];
  if (crowd !== null) lead.push(`At ${crowd}/${crowd}`);
  if (time) lead.push(lead.length ? `from ${time}` : `At ${time}`);

  let tail: string;
  if (readOnce) tail = "the first person to open it reads it, then it burns";
  else if (lead.length) tail = "it opens for everyone at once";
  else tail = "anyone who scans can read it right away";

  steps.push(lead.length ? `${lead.join(", ")}, ${tail}.` : `${cap(tail)}.`);
  return steps;
}

/** Formats an ISO time in the reader's own browser time zone (never UTC). */
export function formatOpenTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
