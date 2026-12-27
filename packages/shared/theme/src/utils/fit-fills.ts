import { differenceEuclidean } from 'culori';

import { generatePalette } from '../palette.js';
import { generateTheme, validateTheme } from '../theme.js';
import { colorVar } from '../tokens.types.js';
import type { Bases, Ramp } from '../palette.js';
import type { ColorRole, PaletteFamily } from '../tokens.types.js';
import type { Declarations } from '../theme.types.js';

/**
 * The roles that paint a family's own colour. The first is the fill; the rest are its
 * states, each one rung further along, as the reference has them.
 */
export const FILLS: ReadonlyArray<
  readonly [family: PaletteFamily, roles: readonly ColorRole[]]
> = [
  ['primary', ['primary', 'primary-hover', 'primary-active']],
  ['secondary', ['secondary', 'secondary-hover', 'secondary-active']],
  ['accent', ['accent', 'accent-hover', 'accent-active']],
  ['negative', ['destructive', 'destructive-hover', 'destructive-active']],
  ['negative', ['error']],
  ['success', ['success']],
  ['warning', ['warning']],
  ['info', ['info']],
];

const distance = differenceEuclidean('oklab');

/**
 * Point the fills of the PICKED families at the legal rungs closest to what was picked.
 *
 * A legal theme is not yet the colour somebody chose (ADR-0033 §2): light points
 * `primary` at a rung of fixed lightness, so a coral came out burgundy. This tries the
 * rungs nearest first and keeps the first that breaks nothing.
 *
 * NOT A SOLVER. A handful of candidates per fill, `validateTheme` as the judge, and only
 * the fill moves. When no candidate is legal the reference's own rung stays.
 *
 * FOR A LIGHT THEME. A dark one derives a base for its own lightness, so its reference
 * rung already is that base; the states also ramp the other way there.
 */
export function fitFills(
  declared: Declarations,
  bases: Bases,
  ramp: Ramp,
  picked: readonly PaletteFamily[],
): Map<string, string> {
  const fitted = new Map(declared);
  const palette = generatePalette(bases, ramp);
  const problems = (candidate: Declarations) =>
    validateTheme(generateTheme(candidate, bases, ramp)).map((v) => v.message);

  for (const [family, roles] of FILLS) {
    if (!picked.includes(family)) continue;

    // Judged on what it ADDS, so a problem elsewhere does not veto every candidate.
    const already = new Set(problems(fitted));
    const candidates = ramp
      .slice(0, ramp.length - roles.length + 1)
      .map((rung, index) => ({
        steps: ramp.slice(index, index + roles.length).map((r) => r.step),
        apart: distance(palette[family][rung.step] as string, bases[family]),
      }))
      .sort((a, b) => a.apart - b.apart);

    for (const { steps } of candidates) {
      const pointed = roles.map(
        (role, index) =>
          [
            colorVar(role),
            `var(--fm-palette-${family}-${steps[index]})`,
          ] as const,
      );
      const candidate = new Map([...fitted, ...pointed]);
      if (problems(candidate).every((message) => already.has(message))) {
        for (const [name, value] of pointed) fitted.set(name, value);
        break;
      }
    }
  }

  return fitted;
}
