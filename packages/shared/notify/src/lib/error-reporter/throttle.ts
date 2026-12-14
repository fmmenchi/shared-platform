import type { CapDrop, ThrottleDecision } from './error-reporter.types.js';

const HOUR = 60 * 60 * 1000;

/**
 * Fingerprints remembered at most. Each one is a few strings, but an unbounded map is a leak in
 * the one process that is already having a bad day: past this, entries whose window is over
 * and that owe no suppressed count are forgotten first, then the oldest.
 */
const MAX_TRACKED = 500;

interface Entry {
  /** When this fingerprint was last let through. */
  lastSent: number;
  /** Occurrences swallowed since then. */
  suppressed: number;
}

/**
 * Decides, for each report, whether it goes out. In memory and per process: a restart forgets
 * every window and counter, and two instances of an app each keep their own — two replicas
 * each send their one report per window.
 *
 * Two independent limits, applied in this order:
 *   1. per fingerprint — the same error goes out once per `windowMs`; the next one that goes
 *      out carries how many were swallowed in between;
 *   2. per clock hour (UTC), all fingerprints together — a storm of DISTINCT errors, which the
 *      first limit cannot see, stops at `maxPerHour`. What the cap swallowed is handed back
 *      once, with the first report after the hour turns. There is no timer: a process that
 *      never reports again never sends that summary, and that is the price of a brick that
 *      leaves nothing running behind it (a Worker would not even allow it).
 *
 * `decide` is synchronous on purpose: the caller takes the decision BEFORE its first `await`,
 * so two concurrent reports of the same error cannot both read "not sent yet".
 */
export function createThrottle({
  windowMs,
  maxPerHour,
}: {
  windowMs: number;
  maxPerHour: number;
}): { decide(fingerprint: string, now: number): ThrottleDecision } {
  const entries = new Map<string, Entry>();
  let hourStart = -1;
  let sentThisHour = 0;
  let droppedThisHour = 0;

  function prune(now: number): void {
    if (entries.size < MAX_TRACKED) return;
    for (const [key, entry] of entries) {
      if (entry.suppressed === 0 && now - entry.lastSent >= windowMs) {
        entries.delete(key);
      }
    }
    // Still full: forget the oldest. Map iteration is insertion order, and a key is re-inserted
    // each time it is sent, so the first key is the one sent longest ago.
    while (entries.size >= MAX_TRACKED) {
      const oldest = entries.keys().next().value;
      if (oldest === undefined) break;
      entries.delete(oldest);
    }
  }

  function turnHour(now: number): CapDrop | undefined {
    const current = Math.floor(now / HOUR) * HOUR;
    if (current === hourStart) return undefined;
    const dropped: CapDrop | undefined =
      droppedThisHour > 0 ? { count: droppedThisHour, hourStart } : undefined;
    hourStart = current;
    sentThisHour = 0;
    droppedThisHour = 0;
    return dropped;
  }

  return {
    decide(fingerprint, now) {
      const capDropped = turnHour(now);
      const capField = capDropped ? { capDropped } : {};
      const entry = entries.get(fingerprint);

      if (entry && now - entry.lastSent < windowMs) {
        entry.suppressed += 1;
        return { send: false, ...capField };
      }
      if (sentThisHour >= maxPerHour) {
        // Not counted against the fingerprint: it was never SENT, so its window has not
        // started, and the cap summary already accounts for it.
        droppedThisHour += 1;
        return { send: false, ...capField };
      }

      sentThisHour += 1;
      const suppressed = entry?.suppressed ?? 0;
      const since = entry?.lastSent;
      entries.delete(fingerprint);
      prune(now);
      entries.set(fingerprint, { lastSent: now, suppressed: 0 });
      return {
        send: true,
        suppressed,
        ...(suppressed > 0 && since !== undefined ? { since } : {}),
        ...capField,
      };
    },
  };
}
