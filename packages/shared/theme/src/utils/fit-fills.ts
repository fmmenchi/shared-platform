import { clampChroma, converter, differenceEuclidean, parse } from 'culori';

import { generatePalette } from '../palette.js';
import { toTheme, validateTheme } from '../theme.js';
import { colorVar, MARK_FAMILIES, PALETTE_FAMILIES } from '../tokens.types.js';
import {
  baseChannels,
  channelsOf,
  relativeRung,
  writtenBase,
} from './declare-theme.js';
import { resolveCssVar } from './parse-css.js';
import type { Bases, Ramp } from '../palette.js';
import type { ColorRole, PaletteFamily } from '../tokens.types.js';
import type { Declarations } from '../theme.types.js';

/**
 * The roles that paint a family's own colour. The first is the fill; the rest are its
 * states.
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

/** Some roles, and what each would be declared as. */
type Candidate = ReadonlyArray<readonly [role: ColorRole, value: string]>;

type MarkFamily = (typeof MARK_FAMILIES)[number];

const distance = differenceEuclidean('oklab');
const toOklch = converter('oklch');

/** How far a fill may leave the picked colour, and in what steps. */
const FARTHEST = 0.3;
const STEP = 0.01;
/** What hover adds, and active adds again. */
const STATE = 0.035;
/** Past these a fill has no room left to lighten, or to darken, that anybody could see. */
const NEAR_WHITE = 0.88;
const NEAR_BLACK = 0.2;

/** The rungs of one family, nearest to the picked colour first. */
function* rungs(
  family: PaletteFamily,
  roles: readonly ColorRole[],
  palette: Record<number, string>,
  ramp: Ramp,
  picked: string,
): Generator<Candidate> {
  const nearest = ramp
    .slice(0, ramp.length - roles.length + 1)
    .map((rung, index) => ({
      index,
      apart: distance(palette[rung.step] as string, picked),
    }))
    .sort((a, b) => a.apart - b.apart);

  for (const { index } of nearest) {
    yield roles.map((role, state) => {
      const { step } = ramp[index + state] as Ramp[number];
      return [role, `var(--fm-palette-${family}-${step})`] as const;
    });
  }
}

/**
 * The picked colour as a button, then ever further from it: at each distance with the
 * reference's own text and with the page's, and its states moving away from that text
 * (ADR-0033 §7).
 *
 * The disabled fill gives way too, to its paler neighbour: it is a pale rung, and a pale
 * brand was pushed off its own colour to stay apart from it.
 */
function* fills(
  family: MarkFamily,
  picked: string,
  ramp: Ramp,
  vars: Declarations,
): Generator<Candidate> {
  const base = baseChannels(picked);
  const inks = [`--fm-color-${family}-foreground`, '--fm-color-foreground'].map(
    (name) => {
      const value = vars.get(name) as string;
      const ink = toOklch(parse(resolveCssVar(value, vars)));
      return { value, lightens: (ink?.l ?? 1) < 0.5 };
    },
  );

  const rung = (step: number) => `var(--fm-palette-${family}-${step})`;
  const disabled = vars.get(`--fm-color-${family}-disabled`) as string;
  const index = ramp.findIndex(({ step }) => rung(step) === disabled);
  const paler = ramp[index - 1];
  const disabledText = vars.get(
    `--fm-color-${family}-disabled-foreground`,
  ) as string;
  // Its text is on that neighbour already, so the two change places.
  const unavailable: ReadonlyArray<readonly [fill: string, text: string]> =
    paler
      ? [
          [disabled, disabledText],
          [rung(paler.step), disabled],
        ]
      : [[disabled, disabledText]];

  // Just inside the boundary, so rounding cannot carry it out.
  const at = (l: number) => {
    const { c } = clampChroma({ mode: 'oklch', ...base, l }, 'oklch', 'rgb');
    const inside = `oklch(${l} ${c * 0.995} ${base.h})`;
    return relativeRung(family, base, channelsOf(inside));
  };

  for (let shift = 0; shift <= FARTHEST; shift += STEP) {
    for (const l of shift === 0 ? [base.l] : [base.l - shift, base.l + shift]) {
      if (l < 0 || l > 1) continue;
      const exact = `var(--fm-palette-${family}-base)`;
      for (const fill of shift === 0 ? [exact, at(l)] : [at(l)]) {
        for (const { value, lightens } of inks) {
          const up = l < NEAR_BLACK || (lightens && l <= NEAR_WHITE);
          const from = Math.max(l, up ? NEAR_BLACK : 0);
          const way = up ? STATE : -STATE;
          for (const [off, offText] of unavailable) {
            yield [
              [family, fill],
              [`${family}-foreground`, value],
              [`${family}-hover`, at(from + way)],
              [`${family}-active`, at(from + way * 2)],
              [`${family}-disabled`, off],
              [`${family}-disabled-foreground`, offText],
            ];
          }
        }
      }
    }
  }
}

const isMarked = (family: PaletteFamily): family is MarkFamily =>
  (MARK_FAMILIES as readonly string[]).includes(family);

/**
 * Point the roles of the PICKED families at the legal colours closest to what was picked.
 *
 * A legal theme is not yet the colour somebody chose: the reference points `primary` at a
 * rung of fixed lightness, so a coral came out burgundy. An action takes the picked colour
 * itself where it can, a state takes the closest rung that shows on the page
 * (ADR-0033 §7), and a status, which is also text on the page, takes a rung too.
 *
 * NOT A SOLVER. Candidates in order of distance, `validateTheme` as the judge, and the
 * first that breaks nothing stays. When none is legal the reference's own stays.
 *
 * FOR A LIGHT THEME. A dark one derives a base for its own lightness, so its reference
 * rung already is that base.
 */
export function fitFills(
  declared: Declarations,
  bases: Bases,
  ramp: Ramp,
  picked: readonly PaletteFamily[],
): Map<string, string> {
  const palette = generatePalette(bases, ramp);

  // The stylesheet with this brand's palette in it, so a candidate is resolved the way
  // the finished theme will be, without generating that theme for each one.
  const vars = new Map(declared);
  for (const family of PALETTE_FAMILIES) {
    vars.set(`--fm-palette-${family}-base`, writtenBase(bases[family]));
    for (const [step, value] of Object.entries(palette[family])) {
      vars.set(`--fm-palette-${family}-${step}`, value);
    }
  }

  const fitted = new Map(declared);
  const theme = toTheme(vars) as Record<string, string>;
  const problems = (candidate: Record<string, string>) =>
    validateTheme(candidate).map((violation) => violation.message);

  const settle = (candidates: Iterable<Candidate>) => {
    // Judged on what it ADDS, so a problem elsewhere does not veto every candidate.
    const already = new Set(problems(theme));
    for (const candidate of candidates) {
      const resolved = candidate.map(
        ([role, value]) => [role, resolveCssVar(value, vars)] as const,
      );
      const next = { ...theme, ...Object.fromEntries(resolved) };
      if (!problems(next).every((message) => already.has(message))) continue;

      Object.assign(theme, next);
      for (const [role, value] of candidate) fitted.set(colorVar(role), value);
      return;
    }
  };

  for (const [family, roles] of FILLS) {
    if (!picked.includes(family)) continue;
    const from = (these: readonly ColorRole[]) =>
      rungs(family, these, palette[family], ramp, bases[family]);

    if (isMarked(family)) {
      settle(from([`${family}-mark`]));
      settle(fills(family, bases[family], ramp, vars));
    } else {
      settle(from(roles));
    }
  }

  return fitted;
}
