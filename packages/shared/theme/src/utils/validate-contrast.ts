/**
 * CONTRAST — the pairs a theme declares, the floors they must clear, and the two
 * metrics that judge them.
 *
 * One area, genuinely: the table says WHICH combinations are guaranteed, the
 * floors say HOW MUCH, and the measurement is what turns a pair into a number.
 * Splitting them would mean a caller holding two of the three and having to know
 * they belong together.
 */
import { APCAcontrast, sRGBtoY } from 'apca-w3';
import { converter, parse as parseColor, wcagContrast } from 'culori';

import {
  ACTION_FAMILIES,
  MARK_FAMILIES,
  STATUS_FAMILIES,
} from '../tokens.types.js';
import type { ColorRole } from '../tokens.types.js';
import type { ButtonText } from './button-text.js';
import type { ContrastAdvisory, ThemeViolation } from '../theme.types.js';

type Parsed = NonNullable<ReturnType<typeof parseColor>>;

/**
 * The DECLARED PAIRS — the only role combinations the design system
 * guarantees. Components may set a foreground on a background ONLY when the
 * pairing is declared here; a component that introduces a new pairing must add
 * it (and every theme re-validates against it). `-disabled` pairs are exempt
 * (WCAG 1.4.3 exception).
 */
export const CONTRAST_PAIRS: ReadonlyArray<
  readonly [bg: ColorRole, fg: ColorRole, minimum: number]
> = [
  ...[...ACTION_FAMILIES, ...STATUS_FAMILIES, 'neutral' as const].flatMap(
    (f) =>
      [
        [f, `${f}-foreground`, 4.5],
        [`${f}-subtle`, `${f}-subtle-foreground`, 4.5],
      ] as const,
  ),
  ...ACTION_FAMILIES.flatMap(
    (f) =>
      [
        [`${f}-hover`, `${f}-foreground`, 4.5],
        [`${f}-active`, `${f}-foreground`, 4.5],
      ] as const,
  ),
  ['background', 'foreground', 4.5],
  // Ghost treatment (quiet on surface roles): default text stays `foreground`
  // while the hover/active surfaces are the soft washes — so these pairings
  // are part of the guarantee, not incidental.
  ['muted', 'foreground', 4.5],
  ['neutral-subtle', 'foreground', 4.5],
  ['card', 'card-foreground', 4.5],
  ['popover', 'popover-foreground', 4.5],
  ['muted', 'muted-foreground', 4.5],
  ['background', 'muted-foreground', 4.5],
  ['input', 'input-foreground', 4.5],
  ['background', 'ring', 3], // non-text focus indicator (WCAG 1.4.11)
  // Focus lands inside raised surfaces too (an input in a Dialog, a menu item
  // in a Popover) — the ring must clear 3:1 on every surface it can appear on.
  ['card', 'ring', 3],
  ['popover', 'ring', 3],
  ['input', 'input-invalid', 3], // non-text invalid signal on the field
  ['background', 'input-border', 3], // control boundary vs the page (WCAG 1.4.11)
  // MARKS (ADR-0033 §7): what says selected, on, current or how far. Told from the
  // surface by colour alone, so 3:1 against each one a mark is painted on.
  ...MARK_FAMILIES.flatMap(
    (f) => [[`${f}-mark`, `${f}-mark-foreground`, 4.5]] as const,
  ),
  ['background', 'secondary-mark', 3], // a pressed Toggle, the current page number
  ['background', 'accent-mark', 3], // a completed Stepper step, the current NavLink
  ['accent-subtle', 'accent-mark', 3], // the bar of a NavLink's section
  ['popover', 'primary-mark', 3], // the chosen Select option, a Calendar day
  // A checked radio/checkbox paints its mark in `primary-mark` (via `accent-color`).
  // That mark is the ONLY thing distinguishing checked from unchecked, so it is a
  // non-text state indicator and owes 3:1 against the page (WCAG 1.4.11) — the
  // fill/foreground pair above says nothing about how the control reads on it.
  ['background', 'primary-mark', 3],
  // A fill against its groove — `Progress`'s bar, and `Slider`'s fill and
  // thumb, which share the pairing on purpose ("how far along" is one
  // vocabulary). The fill is the ONLY thing telling how far along from how far
  // to go, so it is a non-text indicator and owes 3:1 (WCAG 1.4.11); no other
  // component makes this pairing, since `muted` is elsewhere a surface for
  // text rather than a track under a fill.
  ['muted', 'primary-mark', 3],
  // And a SELECTED TABLE ROW repaints the surface under that mark. `Table`
  // tints the row `primary-subtle`, so the checked box — which the component
  // insists is the only thing carrying the selected state, since `aria-selected`
  // says nothing inside a `table` — now reads against the tint rather than the
  // page, and so does the focus ring that lands on it. Both cleared 3:1 in the
  // reference theme when the row shipped; neither was declared, so no theme was
  // held to it and the check that would have caught a drift did not exist.
  ['primary-subtle', 'primary-mark', 3],
  ['primary-subtle', 'ring', 3],
  ['background', 'link', 4.5],
  ['background', 'link-hover', 4.5],
  // Links render inside cards/alerts/popovers, not only on the page.
  ['card', 'link', 4.5],
  ['popover', 'link', 4.5],
  ['muted', 'link', 4.5],
  // Status fills double as inline status TEXT on the page ("2 errors" in
  // destructive/success/… colour) — so they must be readable as text. `error`
  // is the field-error message colour (Field).
  ['background', 'success', 4.5],
  ['background', 'warning', 4.5],
  ['background', 'info', 4.5],
  ['background', 'error', 4.5],
  ['selection', 'selection-foreground', 4.5],
  ['tooltip', 'tooltip-foreground', 4.5],
  ['input', 'input-placeholder', 4.5], // placeholder is text
  ...(['success', 'warning', 'info', 'error', 'neutral'] as const).map(
    (f) => [`${f}-subtle`, `${f}-border`, 3] as const, // tinted alert border
  ),
] as ReadonlyArray<readonly [ColorRole, ColorRole, number]>;

/** WCAG AA for text. The pairs declaring this are the ones APCA also judges. */
const TEXT_RATIO = 4.5;
/** APCA hard floor: the large/bold tier, our smallest text being button labels. */
const APCA_FLOOR = 45;
/** What button text owes when a theme asks for APCA there: Radix's own threshold. */
export const BUTTON_TEXT_FLOOR = 40;
/** APCA body-text guideline. Advisory — reported, never failed. */
const APCA_GUIDELINE = 60;

/**
 * |Lc| for a foreground on a background, or `undefined` if either is unreadable.
 *
 * APCA takes sRGB bytes, so the colours are converted and clamped the way a
 * display would. Absolute because only the magnitude is a floor; the sign
 * encodes which way round the pair is.
 */
export function lightnessContrast(
  foreground: string | undefined,
  background: string | undefined,
): number | undefined {
  if (foreground === undefined || background === undefined) return undefined;
  const toRgb = converter('rgb');
  const y = (value: string): number | undefined => {
    const parsed = parseColor(value);
    if (!parsed) return undefined;
    const { r, g, b } = toRgb(parsed);
    const byte = (x: number) => Math.min(255, Math.max(0, Math.round(x * 255)));
    return sRGBtoY([byte(r), byte(g), byte(b)]);
  };
  const fg = y(foreground);
  const bg = y(background);
  if (fg === undefined || bg === undefined) return undefined;
  return Math.abs(Number(APCAcontrast(fg, bg)));
}

const BUTTON_FILLS = new Set<string>(
  ACTION_FAMILIES.flatMap((f) => [f, `${f}-hover`, `${f}-active`]),
);

/** Whether a pair is the text on a button, at rest or in one of its states. */
export const isButtonText = (bg: string, fg: string) =>
  BUTTON_FILLS.has(bg) &&
  fg === `${bg.replace(/-(hover|active)$/, '')}-foreground`;

/**
 * Pairs that clear both hard floors but sit under the APCA body-text guideline.
 *
 * Separate from `validateTheme()` so that returning `[]` keeps meaning "allowed":
 * an advisory is something to look at, not a reason to refuse a theme.
 */
export function adviseContrast(
  colors: Readonly<Record<string, string>>,
): ContrastAdvisory[] {
  const advisories: ContrastAdvisory[] = [];
  for (const [bg, fg, minimum] of CONTRAST_PAIRS) {
    if (minimum !== TEXT_RATIO) continue;
    const lc = lightnessContrast(colors[fg], colors[bg]);
    if (lc === undefined || lc < APCA_FLOOR || lc >= APCA_GUIDELINE) continue;
    advisories.push({
      pair: [bg, fg],
      lc,
      guideline: APCA_GUIDELINE,
      message: `${bg} × ${fg}: |Lc| ${lc.toFixed(1)} (< ${APCA_GUIDELINE} body-text guideline)`,
    });
  }
  return advisories;
}

/**
 * Every declared pair that fails, on either metric.
 *
 * A pair whose halves did not parse is skipped rather than reported twice — the
 * parse pass already said so, and a second complaint about the same value tells
 * a reader nothing new.
 */
export function validateContrast(
  colors: Readonly<Record<string, string>>,
  parsable: ReadonlyMap<string, Parsed>,
  buttonText: ButtonText = 'wcag',
): ThemeViolation[] {
  const violations: ThemeViolation[] = [];

  for (const [bg, fg, minimum] of CONTRAST_PAIRS) {
    const b = parsable.get(bg);
    const f = parsable.get(fg);
    if (!b || !f) continue;

    const apcaOnly = buttonText === 'apca' && isButtonText(bg, fg);

    const ratio = wcagContrast(b, f);
    if (ratio < minimum && !apcaOnly) {
      violations.push({
        kind: 'contrast',
        pair: [bg, fg],
        ratio,
        minimum,
        message: `${bg} × ${fg}: ${ratio.toFixed(2)} < ${minimum}`,
      });
    }

    // Text pairs carry the second floor. Ring and non-text pairs (minimum 3) do
    // not: APCA's tiers are about reading, and a focus ring is not read.
    if (minimum === TEXT_RATIO) {
      const floor = apcaOnly ? BUTTON_TEXT_FLOOR : APCA_FLOOR;
      const lc = lightnessContrast(colors[fg], colors[bg]);
      if (lc !== undefined && lc < floor) {
        violations.push({
          kind: 'apca',
          pair: [bg, fg],
          lc,
          lcFloor: floor,
          message: `${bg} × ${fg}: |Lc| ${lc.toFixed(1)} < ${floor}`,
        });
      }
    }
  }

  return violations;
}
