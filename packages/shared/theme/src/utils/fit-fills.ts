import {
  clampChroma,
  converter,
  differenceEuclidean,
  parse,
  wcagContrast,
} from 'culori';

import { generatePalette } from '../palette.js';
import { toTheme, validateTheme } from '../theme.js';
import {
  ACTION_FAMILIES,
  colorVar,
  MARK_FAMILIES,
  PALETTE_FAMILIES,
} from '../tokens.types.js';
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

type ActionFamily = (typeof ACTION_FAMILIES)[number];

/** What somebody presses, and the colour it is painted with. */
const ACTIONS: ReadonlyArray<
  readonly [family: PaletteFamily, role: ActionFamily]
> = [
  ['primary', 'primary'],
  ['secondary', 'secondary'],
  ['accent', 'accent'],
  ['negative', 'destructive'],
];

/** Read as text on the page too, so they stay on a rung. */
const STATUSES: ReadonlyArray<
  readonly [family: PaletteFamily, role: ColorRole]
> = [
  ['negative', 'error'],
  ['success', 'success'],
  ['warning', 'warning'],
  ['info', 'info'],
];

/** The roles that paint a family's own colour. */
export const FILLS = [...ACTIONS, ...STATUSES];

/** Some roles, and what each would be declared as. */
type Candidate = ReadonlyArray<readonly [role: ColorRole, value: string]>;

const distance = differenceEuclidean('oklab');
const toOklch = converter('oklch');

/** How far a fill may leave the picked colour, and in what steps. */
const FARTHEST = 0.6;
const STEP = 0.01;
/** What hover adds, and active adds again. */
const STATE = 0.035;
/** Past these a fill has no room left to lighten, or to darken, that anybody could see. */
const NEAR_WHITE = 0.88;
const NEAR_BLACK = 0.2;
/** What a fill owes the surface of a dark page: a navy on it has no hue to be seen by. */
const ON_DARK = 3;

/** The rungs of one family, nearest to its base first. */
function* rungs(
  family: PaletteFamily,
  role: ColorRole,
  palette: Record<number, string>,
  ramp: Ramp,
  base: string,
): Generator<Candidate> {
  const nearest = ramp
    .map(({ step }) => ({
      step,
      apart: distance(palette[step] as string, base),
    }))
    .sort((a, b) => a.apart - b.apart);

  for (const { step } of nearest) {
    yield [[role, `var(--fm-palette-${family}-${step})`]];
  }
}

/**
 * The picked colour as a button, then ever further from it: at each distance with the
 * white text and with dark, and its states moving away from that text (ADR-0033 §7).
 *
 * WRITTEN OFF THE THEME'S BASE, which in a dark theme is not the picked colour: that one
 * is made for a dark page, and the marks and the links are what need it.
 *
 * The disabled fill gives way too, to its paler neighbour: it is a pale rung, and a pale
 * brand was pushed off its own colour to stay apart from it.
 */
function* fills(
  family: PaletteFamily,
  role: ActionFamily,
  colour: string,
  ramp: Ramp,
  vars: Declarations,
): Generator<Candidate> {
  const base = channelsOf(vars.get(`--fm-palette-${family}-base`) as string);
  const picked = baseChannels(colour);
  const resolved = (name: ColorRole) =>
    resolveCssVar(vars.get(colorVar(name)) as string, vars);
  const lightness = (css: string) => toOklch(parse(css))?.l ?? 1;

  const dark = lightness(resolved('background')) < 0.5;
  const card = resolved('card');
  const shows = (fill: string) =>
    !dark || wcagContrast(resolveCssVar(fill, vars), card) >= ON_DARK;

  // White first, then the dark ink this theme already writes with.
  const inks = (
    [
      'primary-foreground',
      dark ? 'primary-mark-foreground' : 'foreground',
    ] as const
  ).map((name) => ({
    value: vars.get(colorVar(name)) as string,
    lightens: lightness(resolved(name)) < 0.5,
  }));

  const rung = (step: number) => `var(--fm-palette-${family}-${step})`;
  const disabled = vars.get(`--fm-color-${role}-disabled`) as string;
  const index = ramp.findIndex(({ step }) => rung(step) === disabled);
  const paler = ramp[index - 1];
  const disabledText = vars.get(
    `--fm-color-${role}-disabled-foreground`,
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
    const { c } = clampChroma({ mode: 'oklch', ...picked, l }, 'oklch', 'rgb');
    const inside = `oklch(${l} ${c * 0.995} ${picked.h})`;
    return relativeRung(family, base, channelsOf(inside));
  };

  const isBase =
    base.l === picked.l && base.c === picked.c && base.h === picked.h;
  const exact = isBase
    ? `var(--fm-palette-${family}-base)`
    : relativeRung(family, base, picked);

  for (let shift = 0; shift <= FARTHEST; shift += STEP) {
    const { l: start } = picked;
    for (const l of shift === 0 ? [start] : [start - shift, start + shift]) {
      if (l < 0 || l > 1) continue;
      for (const fill of shift === 0 ? [exact, at(l)] : [at(l)]) {
        if (!shows(fill)) continue;
        for (const { value, lightens } of inks) {
          const up = l < NEAR_BLACK || (lightens && l <= NEAR_WHITE);
          const from = Math.max(l, up ? NEAR_BLACK : 0);
          const way = up ? STATE : -STATE;
          for (const [off, offText] of unavailable) {
            yield [
              [role, fill],
              [`${role}-foreground`, value],
              [`${role}-hover`, at(from + way)],
              [`${role}-active`, at(from + way * 2)],
              [`${role}-disabled`, off],
              [`${role}-disabled-foreground`, offText],
            ];
          }
        }
      }
    }
  }
}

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
 * BOTH SCHEMES, ONE RULE. `bases` are the theme's own, and `colours` what was picked: the
 * same in light, while a dark theme derives its bases from them.
 */
export function fitFills(
  declared: Declarations,
  bases: Bases,
  ramp: Ramp,
  picked: readonly PaletteFamily[],
  colours: Bases = bases,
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

  const nearest = (family: PaletteFamily, role: ColorRole) =>
    rungs(family, role, palette[family], ramp, bases[family]);

  for (const family of MARK_FAMILIES) {
    if (picked.includes(family)) settle(nearest(family, `${family}-mark`));
  }
  for (const [family, role] of ACTIONS) {
    if (!picked.includes(family)) continue;
    settle(fills(family, role, colours[family], ramp, vars));
  }
  for (const [family, role] of STATUSES) {
    if (picked.includes(family)) settle(nearest(family, role));
  }

  return fitted;
}
