import { RADIUS_TOKENS } from '../tokens.types.js';
import type { Declarations } from '../theme.types.js';

/**
 * How round the corners are, as what the stylesheet's own radii are multiplied by.
 *
 * A FACTOR AND NOT FOUR NUMBERS: the values are the design system's, and this package
 * holds none. The proportions between a checkbox and a dialog stay as they were drawn.
 */
const FACTORS = { sharp: 0, medium: 1, soft: 2 } as const;

export type Radius = keyof typeof FACTORS;
export const RADII = Object.keys(FACTORS) as readonly Radius[];

/** The same declarations with their corners made sharper or softer. */
export function withRadius(
  declared: Declarations,
  radius: Radius,
): Declarations {
  const factor = FACTORS[radius];
  if (factor === 1) return declared;

  const scaled = new Map(declared);
  for (const token of RADIUS_TOKENS) {
    const name = `--fm-radius-${token}`;
    const value = declared.get(name);
    if (value === undefined) continue;

    const length = /^(\d*\.?\d+)(rem|px)$/.exec(value.trim());
    if (!length) {
      throw new Error(`${name} is not a length in rem or px: "${value}".`);
    }
    scaled.set(name, `${Number(length[1]) * factor}${length[2]}`);
  }
  return scaled;
}
