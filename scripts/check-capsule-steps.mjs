// Run: node --experimental-strip-types scripts/check-capsule-steps.mjs
import assert from "node:assert/strict";
const { buildSteps } = await import("../src/lib/capsuleSteps.ts");

const cases = [
  [{ crowd: 3, time: null, readOnce: false }, ["Ask 3 phones to scan this QR.", "Watch the live counter climb.", "At 3/3, it opens for everyone at once."]],
  [{ crowd: 1, time: null, readOnce: false }, ["Ask 1 phone to scan this QR.", "Watch the live counter climb.", "At 1/1, it opens for everyone at once."]],
  [{ crowd: 3, time: "20:30", readOnce: false }, ["Ask 3 phones to scan this QR.", "Watch the live counter climb.", "At 3/3, from 20:30, it opens for everyone at once."]],
  [{ crowd: 3, time: null, readOnce: true }, ["Ask 3 phones to scan this QR.", "Watch the live counter climb.", "At 3/3, the first person to open it reads it, then it burns."]],
  [{ crowd: 3, time: "20:30", readOnce: true }, ["Ask 3 phones to scan this QR.", "Watch the live counter climb.", "At 3/3, from 20:30, the first person to open it reads it, then it burns."]],
  [{ crowd: null, time: "20:30", readOnce: false }, ["Share this QR or link.", "At 20:30, it opens for everyone at once."]],
  [{ crowd: null, time: "20:30", readOnce: true }, ["Share this QR or link.", "At 20:30, the first person to open it reads it, then it burns."]],
  [{ crowd: null, time: null, readOnce: true }, ["Share this QR or link.", "The first person to open it reads it, then it burns."]],
  [{ crowd: null, time: null, readOnce: false }, ["Share this QR or link.", "Anyone who scans can read it right away."]],
];
for (const [rules, want] of cases) assert.deepEqual(buildSteps(rules), want, JSON.stringify(rules));
console.log(`capsuleSteps: ${cases.length} cases OK`);
