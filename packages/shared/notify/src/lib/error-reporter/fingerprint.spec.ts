import { fingerprintOf, normaliseMessage } from './fingerprint.js';

describe('normaliseMessage', () => {
  it.each([
    ['Reservation 1042 not found', 'Reservation <n> not found'],
    ['Reservation R-1042 not found', 'Reservation <id> not found'],
    ['user usr_8f3k2 is locked', 'user <id> is locked'],
    ['no row for 3f2a9c1e-7b4d-4e8a-9c2f-1a2b3c4d5e6f', 'no row for <id>'],
    ['hash 5f4dcc3b5aa765d61d8327deb882cf99 mismatch', 'hash <id> mismatch'],
    ['guest "Mario Rossi" has no room', 'guest "?" has no room'],
    ["guest 'Anna 2' has no room", 'guest "?" has no room'],
    ['took 12.5s, limit 3,000', 'took <n>s, limit <n>'],
    ['  spaced\n  out  ', 'spaced out'],
  ])('%s → %s', (input, expected) => {
    expect(normaliseMessage(input)).toBe(expected);
  });

  it('makes the same failure on two records the same message', () => {
    expect(normaliseMessage('Booking 77 for "Ada" failed')).toBe(
      normaliseMessage('Booking 912 for "Grace" failed'),
    );
  });

  it('keeps different failures apart', () => {
    expect(normaliseMessage('Booking 77 not found')).not.toBe(
      normaliseMessage('Booking 77 already paid'),
    );
  });

  it('is bounded, however long the message', () => {
    expect(normaliseMessage('word '.repeat(1000)).length).toBeLessThanOrEqual(
      200,
    );
  });
});

describe('fingerprintOf', () => {
  const error = (name: string, message: string) => ({
    name,
    message,
    causes: [],
  });

  it('is where + name + normalised message', () => {
    expect(fingerprintOf('action a', error('Error', 'row 1'))).toBe(
      fingerprintOf('action a', error('Error', 'row 2')),
    );
  });

  it('separates the same message thrown in two places, or as two error types', () => {
    const base = fingerprintOf('action a', error('Error', 'boom'));
    expect(fingerprintOf('action b', error('Error', 'boom'))).not.toBe(base);
    expect(fingerprintOf('action a', error('TypeError', 'boom'))).not.toBe(
      base,
    );
  });
});
