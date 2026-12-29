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
import { buttonTextOf } from './button-text.js';
import {
  baseChannels,
  channelsOf,
  relativeRung,
  writtenBase,
} from './declare-theme.js';
import { resolveCssVar } from './parse-css.js';
import { adviseContrast } from './validate-contrast.js';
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
 * A link on each rung, nearest to the brand first, its hover one rung further from the
 * page. A button's label sits on the brand and a link sits on the page, so the link is
 * where a brand is read as text (ADR-0033 §7).
 */
function* links(nearest: Iterable<Candidate>, ramp: Ramp, dark: boolean) {
  const rung = (step: number) => `var(--fm-palette-primary-${step})`;
  for (const candidate of nearest) {
    const at = ramp.findIndex(({ step }) => rung(step) === candidate[0]?.[1]);
    const further = ramp[at + (dark ? -1 : 1)];
    if (!further) continue;
    yield [...candidate, ['link-hover', rung(further.step)]] as Candidate;
  }
}

/**
 * The picked colour as a button, then ever further from it, its states moving away from
 * the text (ADR-0033 §7).
 *
 * THE PICKED COLOUR WINS OVER THE COLOUR OF ITS TEXT. White is tried first at each
 * distance, so it is what a fill gets when it has to move anyway. A coral does not have
 * to: it stays, with dark text, because white on it is 3.1:1. A theme that asks for APCA
 * on its buttons gets white there (ADR-0033 §10).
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
  const buttonText = buttonTextOf(declared);
  const theme = toTheme(vars) as Record<string, string>;
  const advice = (candidate: Record<string, string>) =>
    adviseContrast(candidate).map(({ pair }) => pair.join());

  const settle = (candidates: Iterable<Candidate>, comfortable = false) => {
    // Judged on what it ADDS, so a problem elsewhere does not veto every candidate. One on
    // a role it sets is never excused, even when it reads the same as the one before.
    const already = new Set(
      validateTheme(theme, buttonText).map(({ message }) => message),
    );
    const advised = new Set(advice(theme));
    for (const candidate of candidates) {
      const resolved = candidate.map(
        ([role, value]) => [role, resolveCssVar(value, vars)] as const,
      );
      const next = { ...theme, ...Object.fromEntries(resolved) };
      const sets = new Set<string>(candidate.map(([role]) => role));
      const legal = validateTheme(next, buttonText).every(
        ({ message, role, pair }) =>
          already.has(message) &&
          !(pair ?? [role]).some((name) => name && sets.has(name)),
      );
      if (!legal) continue;
      if (comfortable && !advice(next).every((pair) => advised.has(pair)))
        continue;

      Object.assign(theme, next);
      for (const [role, value] of candidate) fitted.set(colorVar(role), value);
      return true;
    }
    return false;
  };

  const nearest = (family: PaletteFamily, role: ColorRole) =>
    rungs(family, role, palette[family], ramp, bases[family]);

  /** The closest rung that also meets the body-text guideline, or the closest legal one. */
  const settleRung = (family: PaletteFamily, role: ColorRole) =>
    settle(nearest(family, role), true) || settle(nearest(family, role));

  for (const family of MARK_FAMILIES) {
    if (picked.includes(family)) settleRung(family, `${family}-mark`);
  }
  if (picked.includes('primary')) {
    const dark = (toOklch(parse(theme['background'] as string))?.l ?? 1) < 0.5;
    const candidates = () => links(nearest('primary', 'link'), ramp, dark);
    if (!settle(candidates(), true)) settle(candidates());
  }
  for (const [family, role] of ACTIONS) {
    if (!picked.includes(family)) continue;
    settle(fills(family, role, colours[family], ramp, vars));
  }
  for (const [family, role] of STATUSES) {
    if (picked.includes(family)) settleRung(family, role);
  }

  return fitted;
}
