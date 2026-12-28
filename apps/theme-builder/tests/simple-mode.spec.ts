import { completeTheme, toTheme, validateTheme } from '@fmmenchi/theme';
import { describe, expect, it } from 'vitest';

import { hydrateDeclarations } from '../app/shared/state/declarations';
import { readDeclarations } from '../app/shared/logic/theme/declarations.server';
import { GRID } from './grid';

/**
 * ANY COLOUR GIVES A LEGAL THEME, in both schemes — what the simple mode promises
 * (ADR-0033 §2). Measured on the grid `ramp.spec.ts` uses, and it lives beside it: the
 * engine may not read `vars.css`, which belongs to a client package.
 */
const reference = hydrateDeclarations(readDeclarations());

const problems = (declarations: Record<string, string>) =>
  validateTheme(
    toTheme(new Map(Object.entries(declarations))) as Record<string, string>,
  ).map((violation) => violation.message);

describe('the simple mode', () => {
  it.each([
    ['only the primary is picked', false],
    ['every family is picked', true],
  ])(
    'is allowed for every brand on the grid when %s',
    (_, all) => {
      const failures = GRID.flatMap(([label, bases]) => {
        const picked = all ? bases : { primary: bases.primary };
        const { light, dark } = completeTheme(reference, picked);
        return [
          ...problems(light.declarations).map((m) => `${label} light: ${m}`),
          ...problems(dark.declarations).map((m) => `${label} dark: ${m}`),
        ];
      });

      expect(failures, failures.slice(0, 5).join('\n')).toEqual([]);
    },
    30_000,
  );

  // Each of these once stopped the generator: a value fitted to the sRGB boundary, then
  // rounded past it. The grid never lands there, so they are named.
  it.each(['#3ecf8e', '#3aa85b', '#cb3bff', '#fc8e00', '#00cc95', '#205cff'])(
    'is allowed for %s, which sits on the gamut boundary',
    (primary) => {
      const { light, dark } = completeTheme(reference, { primary });

      expect(problems(light.declarations)).toEqual([]);
      expect(problems(dark.declarations)).toEqual([]);
    },
  );

  // ADR-0033 §7: an action takes the picked colour, whatever its lightness, except in the
  // narrow band where neither white nor dark text is legible on it.
  it.each([
    ['#40e0d0', 'turquoise'],
    ['#a3e635', 'lime'],
    ['#ff5a5f', 'coral'],
    ['#38bdf8', 'sky'],
    ['#635bff', 'violet'],
    ['#1e3a8a', 'navy'],
    ['#fff3c4', 'cream'],
    ['#ffffff', 'white'],
    ['#000000', 'black'],
  ])('puts %s (%s) on a button as it is', (picked) => {
    for (const family of ['primary', 'secondary', 'accent'] as const) {
      const { light } = completeTheme(reference, { [family]: picked });
      expect(light.fills[0]?.rendered).toBe(picked);
      expect(problems(light.declarations)).toEqual([]);
    }
  });

  it('gives a near-black button a hover somebody can see', () => {
    const { light } = completeTheme(reference, { primary: '#000000' });
    const theme = toTheme(new Map(Object.entries(light.declarations)));
    expect(theme['primary-hover']).toMatch(/^oklch\(23\.5% /);
  });

  it('never puts the disabled text on its own colour', () => {
    // The disabled fill gives way to a pale brand, onto the rung its text was on.
    for (const primary of ['#40e0d0', '#a3e635', '#ffd400', '#1e3a8a']) {
      const { light } = completeTheme(reference, { primary });
      const theme = toTheme(new Map(Object.entries(light.declarations)));
      expect(theme['primary-disabled']).not.toBe(
        theme['primary-disabled-foreground'],
      );
    }
  });
});
