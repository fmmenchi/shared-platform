import { describe, expect, it } from 'vitest';

import { declareTheme } from './declare-theme.js';
import { parseTheme } from '../theme.js';
import { readRamp } from './read-ramp.js';
import type { Bases, Ramp } from '../palette.js';

/** Different lightness and chroma per family, as real bases have. */
const BASES: Bases = {
  primary: 'oklch(55% 0.1406 255)',
  secondary: 'oklch(57% 0.0521 256)',
  accent: 'oklch(54% 0.0708 195)',
  negative: 'oklch(57% 0.1823 27)',
  success: 'oklch(55% 0.1167 150)',
  warning: 'oklch(60% 0.099 78)',
  info: 'oklch(56% 0.1094 245)',
};

const RAMP: Ramp = [
  { step: 50, lightness: 0.95, chroma: 0.02 },
  { step: 300, lightness: 0.74, chromaFactor: 0.5 },
  { step: 700, lightness: 0.42, chromaFactor: 0.8 },
];

const written = (ramp: Ramp) =>
  new Map(Object.entries(declareTheme(new Map(), BASES, ramp)));

describe('readRamp', () => {
  it('reads back the ramp a stylesheet was written from', () => {
    const read = readRamp(written(RAMP));

    expect(read.map((rung) => rung.step)).toEqual([50, 300, 700]);
    read.forEach((rung, index) => {
      const stated = RAMP[index];
      expect(rung.lightness).toBeCloseTo(stated?.lightness ?? 0, 3);
      // Which of the two was stated has to survive, not only its value: a share of
      // the base and an absolute chroma are different ramps for the next brand.
      expect(rung.chroma === undefined).toBe(stated?.chroma === undefined);
      expect(rung.chroma ?? rung.chromaFactor).toBeCloseTo(
        stated?.chroma ?? stated?.chromaFactor ?? 0,
        2,
      );
    });
  });

  it('REFUSES a stylesheet whose families are not on one ramp', () => {
    const declared = written(RAMP);
    declared.set('--fm-palette-accent-700', 'oklch(0.6 0.05 195)');

    expect(() => readRamp(declared)).toThrow(/disagree on the lightness.*700/);
  });

  it('REFUSES a stylesheet with no ramp in it', () => {
    expect(() =>
      readRamp(parseTheme(':root {\n  --fm-color-primary: red;\n}')),
    ).toThrow(/No ramp to read/);
  });
});
