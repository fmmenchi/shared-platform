import { converter, parse as parseColor } from 'culori';

import { generatePalette } from '../palette.js';
import { PALETTE_FAMILIES } from '../tokens.types.js';
import type { Bases, Ramp } from '../palette.js';
import type { Declarations } from '../theme.types.js';

const toOklch = converter('oklch');
const brandFamilies = new Set<string>(PALETTE_FAMILIES);

/**
 * Rounded because it was measured, not for tidiness: unrounded, one brand gave values
 * that differed at the seventeenth decimal between Node and Chromium.
 */
const round = (value: number, places: number) => Number(value.toFixed(places));

/** The hair keeps a ratio of exactly 1 from landing on 0.9999. */
const floor = (value: number, places: number) =>
  Math.floor(value * 10 ** places + 1e-6) / 10 ** places;

interface Channels {
  readonly l: number;
  readonly c: number;
  readonly h: number;
}

function channelsOf(css: string): Channels {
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
function relativeRung(family: string, base: Channels, rung: Channels): string {
  const offset = round(rung.l - base.l, 4);
  const factor = base.c < 1e-6 ? 1 : floor(rung.c / base.c, 4);

  const l =
    offset === 0
      ? 'l'
      : `calc(l ${offset > 0 ? '+' : '-'} ${Math.abs(offset)})`;
  const c = factor === 1 ? 'c' : `calc(c * ${factor})`;
  return `oklch(from var(--fm-palette-${family}-base) ${l} ${c} h)`;
}

/**
 * A brand as complete declarations: seven bases, every rung, every role.
 *
 * NOT THE 84 FINISHED COLOURS. Those are a photograph of a theme, with nothing left to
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
    const { l, c, h } = channelsOf(bases[family]);
    declarations[`--fm-palette-${family}-base`] = `oklch(${l} ${c} ${h})`;
  }

  for (const family of PALETTE_FAMILIES) {
    const base = channelsOf(bases[family]);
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

  return declarations;
}
