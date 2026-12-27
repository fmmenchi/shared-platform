import { converter, parse as parseColor } from 'culori';

import { toPalette } from '../palette.js';
import { PALETTE_FAMILIES } from '../tokens.types.js';
import { resolveCssVar } from './parse-css.js';
import type { Ramp, Rung } from '../palette.js';
import type { Declarations } from '../theme.types.js';

const toOklch = converter('oklch');

interface Sample {
  readonly lightness: number;
  readonly chroma: number;
  /** How much of its own base's chroma this family keeps here. */
  readonly share: number;
}

const round = (value: number, places: number) => Number(value.toFixed(places));

/** Relative spread: 0 when every family agrees. */
function spread(values: readonly number[]): number {
  const max = Math.max(...values);
  return max === 0 ? 0 : (max - Math.min(...values)) / max;
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] as number;
}

/**
 * How far families may disagree on a rung's lightness before it is not one ramp.
 * A stylesheet states an offset per family, so rounding alone moves this a little.
 */
const SAME_LIGHTNESS = 0.005;

function toRung(step: number, samples: readonly Sample[]): Rung {
  const lightnesses = samples.map((sample) => sample.lightness);
  if (Math.max(...lightnesses) - Math.min(...lightnesses) > SAME_LIGHTNESS) {
    throw new Error(
      `The families disagree on the lightness of rung ${step} (${lightnesses.join(', ')}), so the stylesheet does not state one ramp.`,
    );
  }

  const lightness = round(median(lightnesses), 3);
  const chromas = samples.map((sample) => sample.chroma);
  const shares = samples.map((sample) => sample.share);

  // Whichever quantity the families AGREE on is the one the stylesheet stated: a
  // share of the base for most rungs, an absolute chroma for the two near white.
  return spread(chromas) < spread(shares)
    ? { step, lightness, chroma: round(median(chromas), 3) }
    : { step, lightness, chromaFactor: round(median(shares), 3) };
}

/**
 * The ramp a stylesheet is built on, read back from its rungs.
 *
 * THIS IS WHY NOBODY RESTATES IT (ADR-0033). `vars.css` writes each rung as an offset
 * from its family's base; resolved, every family lands on the same lightness and keeps
 * the same share of its chroma, so the ramp is a fact about the stylesheet rather than
 * a second table to hold equal to it.
 *
 * Pass the declarations in cascade order for a preset: `parseTheme(vars, dark)`.
 */
export function readRamp(declared: Declarations): Ramp {
  const palette = toPalette(declared);
  const byStep = new Map<number, Sample[]>();

  for (const family of PALETTE_FAMILIES) {
    const base = declared.get(`--fm-palette-${family}-base`);
    if (base === undefined) continue;
    const baseChroma = toOklch(parseColor(resolveCssVar(base, declared)))?.c;
    // A grey base says nothing about chroma: every share of zero is zero.
    if (!baseChroma) continue;

    for (const [step, value] of Object.entries(palette[family] ?? {})) {
      const rung = toOklch(parseColor(value));
      if (!rung) continue;
      const samples = byStep.get(Number(step)) ?? [];
      samples.push({
        lightness: rung.l,
        chroma: rung.c,
        share: rung.c / baseChroma,
      });
      byStep.set(Number(step), samples);
    }
  }

  if (byStep.size === 0) {
    throw new Error(
      'No ramp to read: the stylesheet declares no family with a base and rungs.',
    );
  }

  return [...byStep]
    .sort(([a], [b]) => a - b)
    .map(([step, samples]) => toRung(step, samples));
}
