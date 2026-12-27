import { timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';

/** The header the wizard sends the one-time token in. */
export const TOKEN_HEADER = 'x-theme-token';

const same = (a: string, b: string) => {
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  return left.length === right.length && timingSafeEqual(left, right);
};

/**
 * NO OTHER PAGE MAY ANSWER FOR THE PERSON (ADR-0033 §4).
 *
 * Bound to 127.0.0.1, this is still reachable by every page open in their browser. The
 * `Host` check stops a name rebound to this address. The token stops the rest: it is in
 * the address this command printed and nowhere else, and a custom header cannot be sent
 * across origins without a permission this server never gives.
 */
export function isAddressedHere(
  request: IncomingMessage,
  authority: string,
): boolean {
  return request.headers.host === authority;
}

export function isTheWizard(request: IncomingMessage, token: string): boolean {
  const given = request.headers[TOKEN_HEADER];
  return typeof given === 'string' && same(given, token);
}
