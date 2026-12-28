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
});
