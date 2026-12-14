import { createThrottle } from './throttle.js';

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
/** 2026-12-14T14:00:00Z — an hour boundary, so the cap tests read in clock time. */
const T0 = Date.UTC(2026, 11, 14, 14, 0, 0);

describe('createThrottle — per fingerprint', () => {
  it('lets the first one through and swallows the rest of the window', () => {
    const throttle = createThrottle({ windowMs: HOUR, maxPerHour: 100 });
    expect(throttle.decide('a', T0 + 3 * MIN)).toEqual({
      send: true,
      suppressed: 0,
    });
    expect(throttle.decide('a', T0 + 4 * MIN)).toEqual({ send: false });
    expect(throttle.decide('a', T0 + 50 * MIN)).toEqual({ send: false });
  });

  it('the next one out carries how many were swallowed, and since when', () => {
    const throttle = createThrottle({ windowMs: HOUR, maxPerHour: 100 });
    throttle.decide('a', T0 + 3 * MIN);
    for (let i = 0; i < 12; i++) throttle.decide('a', T0 + 10 * MIN + i);
    expect(throttle.decide('a', T0 + 3 * MIN + HOUR)).toEqual({
      send: true,
      suppressed: 12,
      since: T0 + 3 * MIN,
    });
    // …and the counter starts again from zero.
    expect(throttle.decide('a', T0 + 3 * MIN + 2 * HOUR)).toEqual({
      send: true,
      suppressed: 0,
    });
  });

  it('keeps fingerprints apart', () => {
    const throttle = createThrottle({ windowMs: HOUR, maxPerHour: 100 });
    expect(throttle.decide('a', T0).send).toBe(true);
    expect(throttle.decide('b', T0).send).toBe(true);
    expect(throttle.decide('a', T0 + 1).send).toBe(false);
  });

  it('honours a custom window', () => {
    const throttle = createThrottle({ windowMs: 5 * MIN, maxPerHour: 100 });
    throttle.decide('a', T0);
    expect(throttle.decide('a', T0 + 5 * MIN - 1).send).toBe(false);
    expect(throttle.decide('a', T0 + 5 * MIN).send).toBe(true);
  });
});

describe('createThrottle — hourly cap', () => {
  it('stops a storm of DISTINCT errors at maxPerHour', () => {
    const throttle = createThrottle({ windowMs: HOUR, maxPerHour: 3 });
    const sent = Array.from(
      { length: 10 },
      (_, i) => throttle.decide(`e${i}`, T0 + i).send,
    );
    expect(sent.filter(Boolean)).toHaveLength(3);
  });

  it('reports what the cap dropped ONCE, with the first report after the hour turns', () => {
    const throttle = createThrottle({ windowMs: HOUR, maxPerHour: 2 });
    for (let i = 0; i < 7; i++) throttle.decide(`e${i}`, T0 + 10 * MIN + i);

    const first = throttle.decide('later', T0 + HOUR + 5 * MIN);
    expect(first).toEqual({
      send: true,
      suppressed: 0,
      capDropped: { count: 5, hourStart: T0 },
    });
    expect(throttle.decide('later2', T0 + HOUR + 6 * MIN)).not.toHaveProperty(
      'capDropped',
    );
  });

  it('hands the summary back even when the report that turns the hour is itself suppressed', () => {
    const throttle = createThrottle({ windowMs: 2 * HOUR, maxPerHour: 1 });
    throttle.decide('a', T0);
    throttle.decide('b', T0 + 1); // dropped by the cap
    expect(throttle.decide('a', T0 + HOUR + 1)).toEqual({
      send: false,
      capDropped: { count: 1, hourStart: T0 },
    });
  });

  it('a cap drop does not start the fingerprint window: the error is still new next hour', () => {
    const throttle = createThrottle({ windowMs: HOUR, maxPerHour: 1 });
    throttle.decide('a', T0);
    throttle.decide('b', T0 + 1); // dropped by the cap, never sent
    expect(throttle.decide('b', T0 + HOUR + 2)).toMatchObject({
      send: true,
      suppressed: 0,
    });
  });
});

describe('createThrottle — memory', () => {
  it('stays bounded under a flood of distinct fingerprints and still works', () => {
    const throttle = createThrottle({ windowMs: MIN, maxPerHour: 1_000_000 });
    for (let i = 0; i < 5000; i++) throttle.decide(`e${i}`, T0 + i * MIN);
    // The most recent one is still remembered…
    expect(throttle.decide('e4999', T0 + 4999 * MIN + 1).send).toBe(false);
  });
});
