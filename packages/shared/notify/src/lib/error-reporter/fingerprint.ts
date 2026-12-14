import type { DescribedError } from './error-reporter.types.js';

/** Longest normalised message a fingerprint keeps: two errors equal this far are one error. */
const MAX_FINGERPRINT_MESSAGE = 200;

/**
 * The message with what varies between occurrences taken out, so the same failure on a
 * different record is recognised as the same failure.
 *
 * The order matters. Quoted values go first, because what sits between quotes is the most
 * likely to be data (`"Mario Rossi"`, `'R-1042'`) and may itself contain digits. Then the
 * shapes of identifiers — UUIDs, then long hex runs (hashes, Mongo ids), then any token that
 * mixes letters and digits (`R1042`, `usr_8f3k2`) — and only then bare numbers, which would
 * otherwise split those tokens into pieces first.
 */
export function normaliseMessage(message: string): string {
  return message
    .replace(/"[^"]*"|'[^']*'|`[^`]*`/g, '"?"')
    .replace(
      /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
      '<id>',
    )
    .replace(/\b[0-9a-f]{12,}\b/gi, '<id>')
    .replace(/\b(?=[a-z_-]*\d)(?=[\w-]*[a-z])[\w-]{3,}\b/gi, '<id>')
    .replace(/\d+(?:[.,]\d+)*/g, '<n>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_FINGERPRINT_MESSAGE);
}

/**
 * What makes two reports "the same": where it happened, what kind of error, and the message
 * without its data. It never leaves the process — it is a key in the throttle's memory, nothing
 * else — so it holds the raw `where` and name, not a hash.
 */
export function fingerprintOf(where: string, error: DescribedError): string {
  return `${where}\u0000${error.name}\u0000${normaliseMessage(error.message)}`;
}
