import {
  deriveDarkBases,
  PALETTE_FAMILIES,
  readBases,
  type Declarations,
  type PaletteFamily,
} from '@fmmenchi/theme';
import { formatHex, parse } from 'culori';

/**
 * THE SEVEN COLOURS A BRAND HANDS OVER, and the first thing the wizard collects.
 *
 * Kept as sRGB HEX, because that is what `<input type="color">` gives and takes.
 * The conversion to oklch happens where the palette is generated, not here — a
 * store that quietly held a different colour space from its editor would be the
 * kind of mismatch nothing reports.
 *
 * The defaults are `@fmmenchi/tokens`' own bases, read from the stylesheet. That is the
 * honest starting point: a person overriding one colour gets a theme, and the
 * six they did not touch are the house's rather than something invented for the
 * form.
 */
export type Bases = Readonly<Record<PaletteFamily, string>>;

/** The families, in the order the form shows them — the contract's own order. */
export const FAMILIES: readonly PaletteFamily[] = PALETTE_FAMILIES;

/** The lightness the dark bases are restated at — `presets/dark.css`'s own. */
export const DARK_BASE_LIGHTNESS = 0.75;

const toHex = (css: string) => formatHex(parse(css)) ?? css;

const mapBases = (bases: Bases): Bases =>
  Object.fromEntries(
    Object.entries(bases).map(([family, value]) => [family, toHex(value)]),
  ) as Bases;

/**
 * The seven a stylesheet declares, as hex the colour inputs can hold.
 *
 * READ, NOT LISTED. This was a table of hexes kept equal to `vars.css` by a test, and
 * a wizard hosted by the generator opens on the tokens the PERSON has installed, which
 * no table in this app can know (ADR-0033 §4).
 */
export function basesOf(declared: Declarations): Bases {
  return mapBases(readBases(declared));
}

/**
 * THE DARK SEVEN, DERIVED FROM THE LIGHT ONES.
 *
 * A dark theme restates its bases — at lightness 0.75 a colour needs different chroma
 * to read as the same colour it was at 0.55 — so a wizard that asks for seven has to
 * produce fourteen. `deriveDarkBases` is the rule, and it is a rule rather than a
 * table: it carries each base's SHARE of the chroma sRGB allows at its lightness,
 * because that is what "how saturated is this brand" means and an absolute chroma is
 * not (0.14 is 78% of the ceiling at L 0.55 and about 54% at 0.75).
 *
 * THE SHIPPED DARK PRESET IS WHAT THIS PRODUCES from the reference bases, asserted by
 * `@fmmenchi/tokens`' `palette-dark.test.ts` — the preset's seven were hand-picked
 * until they were realigned to this rule, which is what made a dark theme buildable at
 * all. So there is no second list of dark hexes to keep in step with anything: the
 * default is computed, and `dark.spec.ts` checks it against the stylesheet.
 *
 * Converted to hex because that is what `<input type="color">` gives and takes, the
 * same reason the light ones are hex.
 */
export function darkBasesOf(light: Bases): Bases {
  return mapBases(deriveDarkBases(light, DARK_BASE_LIGHTNESS));
}
