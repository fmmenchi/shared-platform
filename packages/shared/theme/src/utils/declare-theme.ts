import { converter, inGamut, parse as parseColor } from 'culori';

import { generatePalette } from '../palette.js';
import { PALETTE_FAMILIES } from '../tokens.types.js';
import { BUTTON_TEXT_VAR, buttonTextOf } from './button-text.js';
import type { Bases, Ramp } from '../palette.js';
import type { Declarations } from '../theme.types.js';

const toOklch = converter('oklch');
const onScreen = inGamut('rgb');
const brandFamilies = new Set<string>(PALETTE_FAMILIES);

/**
 * Rounded because it was measured, not for tidiness: unrounded, one brand gave values
 * that differed at the seventeenth decimal between Node and Chromium.
 */
const round = (value: number, places: number) => Number(value.toFixed(places));

/** The hair keeps a ratio of exactly 1 from landing on 0.9999. */
const floor = (value: number, places: number) =>
  Math.floor(value * 10 ** places + 1e-6) / 10 ** places;

export interface Channels {
  readonly l: number;
  readonly c: number;
  readonly h: number;
}

export function channelsOf(css: string): Channels {
  const parsed = toOklch(parseColor(css));
  if (!parsed) throw new Error(`Not a colour: ${JSON.stringify(css)}.`);
  // A grey has no hue; zero is the convention and is unobservable at chroma 0.
  return {
    l: round(parsed.l, 4),
    c: round(parsed.c, 4),
    h: round(parsed.h ?? 0, 2),
  };
}

/**
 * A picked colour's channels, still on the screen once rounded: `#ffd400` sits on the
 * gamut boundary, and its rounded chroma was past it. A colour picked outside sRGB
 * stays outside, for the validator to name.
 */
export function baseChannels(css: string): Channels {
  const channels = channelsOf(css);
  if (!onScreen(css)) return channels;

  let { c } = channels;
  while (c > 0 && !onScreen({ mode: 'oklch', ...channels, c })) {
    c = round(c - 0.0001, 4);
  }
  return { ...channels, c };
}

/** A base as a theme writes it, so whoever measures one measures what ships. */
export function writtenBase(css: string): string {
  const { l, c, h } = baseChannels(css);
  return `oklch(${l} ${c} ${h})`;
}

/**
 * One rung as relative colour off its base, which is how `vars.css` writes it and what
 * keeps a rebrand seven numbers: change the base and every rung follows.
 *
 * READ BACK OUT OF THE GENERATED RUNG rather than from the ramp, because
 * `generatePalette` clamps chroma into sRGB. Taking the ratio of what survived gives an
 * expression that resolves to that exact colour, with nothing left for a browser to clamp.
 *
 * The ratio is against the base AS WRITTEN and FLOORED: a rung often sits on the gamut
 * boundary, and a ratio rounded up put `#205cff`'s outside it.
 */
export function relativeRung(
  family: string,
  base: Channels,
  rung: Channels,
): string {
  const offset = round(rung.l - base.l, 4);
  const factor = base.c < 1e-6 ? 1 : floor(rung.c / base.c, 4);

  // A rung keeps its base's hue. A colour picked elsewhere may miss it by a fraction of a
  // degree, when the base went through a hex; a grey has none to miss.
  const turn = rung.c === 0 ? 0 : round(rung.h - base.h, 2);

  const moved = (channel: string, by: number) =>
    by === 0
      ? channel
      : `calc(${channel} ${by > 0 ? '+' : '-'} ${Math.abs(by)})`;
  const c = factor === 1 ? 'c' : `calc(c * ${factor})`;
  return `oklch(from var(--fm-palette-${family}-base) ${moved('l', offset)} ${c} ${moved('h', turn)})`;
}

/**
 * A brand as complete declarations: seven bases, every rung, every role, the corners, and
 * the rule its button text follows when it is not WCAG.
 *
 * NOT THE 90 FINISHED COLOURS. Those are a photograph of a theme, with nothing left to
 * recompute when somebody changes one base. The roles stay aliases, and the greys no
 * brand supplies (ADR-0032) are copied verbatim, because a custom property resolves
 * where it is DECLARED and a `[data-theme]` block without them is inert.
 */
export function declareTheme(
  declared: Declarations,
  bases: Bases,
  ramp: Ramp,
): Record<string, string> {
  const declarations: Record<string, string> = {};
  const palette = generatePalette(bases, ramp);

  for (const family of PALETTE_FAMILIES) {
    declarations[`--fm-palette-${family}-base`] = writtenBase(bases[family]);
  }

  for (const family of PALETTE_FAMILIES) {
    const base = baseChannels(bases[family]);
    for (const [step, value] of Object.entries(palette[family])) {
      declarations[`--fm-palette-${family}-${step}`] = relativeRung(
        family,
        base,
        channelsOf(value),
      );
    }
  }

  for (const [name, value] of declared) {
    const stated = /^--fm-palette-([a-z]+)-/.exec(name);
    if (stated && !brandFamilies.has(stated[1] as string)) {
      declarations[name] = value;
    }
  }

  for (const [name, value] of declared) {
    if (name.startsWith('--fm-color-')) declarations[name] = value;
  }

  for (const [name, value] of declared) {
    if (name.startsWith('--fm-radius-')) declarations[name] = value;
  }

  const buttonText = buttonTextOf(declared);
  if (buttonText !== 'wcag') declarations[BUTTON_TEXT_VAR] = buttonText;

  return declarations;
}
