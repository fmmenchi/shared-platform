/**
 * A FEW COLOURS IN, A WHOLE THEME OUT — the simple mode (ADR-0033 §2).
 *
 * Simple is expert with the defaults filled in, and the defaults are the reference the
 * caller hands over: the bases nobody picked, the ramp, where each role points. So
 * there is one data model, and what comes out is what the wizard produces.
 */
import { formatHex } from 'culori';

import { deriveDarkBases } from './palette.js';
import { generateTheme } from './theme.js';
import { PALETTE_FAMILIES } from './tokens.types.js';
import { declareTheme } from './utils/declare-theme.js';
import { FILLS, fitFills } from './utils/fit-fills.js';
import { resolveCssVar } from './utils/parse-css.js';
import { readRamp } from './utils/read-ramp.js';
import type { Bases, Ramp } from './palette.js';
import type { ColorRole, PaletteFamily } from './tokens.types.js';
import type { Declarations } from './theme.types.js';

/** The theme every default comes from, one set of declarations per scheme. */
export interface ThemeReference {
  readonly light: Declarations;
  readonly dark: Declarations;
}

/** What a picked colour became. Shown to the person, because it may differ. */
export interface RenderedFill {
  readonly family: PaletteFamily;
  readonly role: ColorRole;
  readonly picked: string;
  readonly rendered: string;
}

export interface CompletedTheme {
  readonly declarations: Record<string, string>;
  readonly fills: readonly RenderedFill[];
}

/** The seven bases a stylesheet declares. */
export function readBases(declared: Declarations): Bases {
  return Object.fromEntries(
    PALETTE_FAMILIES.map((family) => {
      const base = declared.get(`--fm-palette-${family}-base`);
      if (base === undefined) {
        throw new Error(`The stylesheet declares no base for "${family}".`);
      }
      return [family, resolveCssVar(base, declared)];
    }),
  ) as Bases;
}

function complete(
  declared: Declarations,
  bases: Bases,
  ramp: Ramp,
  picked: Partial<Bases>,
): CompletedTheme {
  const theme = generateTheme(declared, bases, ramp);
  return {
    declarations: declareTheme(declared, bases, ramp),
    fills: FILLS.flatMap(([family, role]) => {
      const colour = picked[family];
      if (colour === undefined) return [];
      const rendered = formatHex(theme[role]) ?? theme[role];
      return [{ family, role, picked: colour, rendered }];
    }),
  };
}

export function completeTheme(
  reference: ThemeReference,
  picked: Partial<Bases>,
): { readonly light: CompletedTheme; readonly dark: CompletedTheme } {
  const families = PALETTE_FAMILIES.filter(
    (family) => picked[family] !== undefined,
  );

  const bases = { ...readBases(reference.light), ...picked } as Bases;
  const ramp = readRamp(reference.light);
  const fitted = fitFills(reference.light, bases, ramp, families);

  // Only what was picked is derived: the other dark bases are the reference's own.
  const derived = deriveDarkBases(bases);
  const darkBases = {
    ...readBases(reference.dark),
    ...Object.fromEntries(families.map((family) => [family, derived[family]])),
  } as Bases;

  const darkRamp = readRamp(reference.dark);
  const fittedDark = fitFills(
    reference.dark,
    darkBases,
    darkRamp,
    families,
    bases,
  );

  return {
    light: complete(fitted, bases, ramp, picked),
    dark: complete(fittedDark, darkBases, darkRamp, picked),
  };
}
