import {
  fitFills,
  PALETTE_FAMILIES,
  withButtonText,
  type Bases,
  type Declarations,
  type Ramp,
} from '@fmmenchi/theme';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { darkBasesOf } from '../logic/theme/bases';
import { useBases } from './bases-store';
import { useButtonText } from './button-text-store';
import { useDeclarations, type Scheme } from './declarations';
import { useRamp } from './ramp-store';

/**
 * WHERE THE ROLES START FOR THIS BRAND: the design system's own map, with the fills
 * and marks of the colours somebody CHANGED moved to the closest legal ones.
 *
 * Without it a coral came out burgundy here and coral from `--primary` (ADR-0033 §2),
 * so the same colour gave two themes. `fitFills` is the engine's, and the generator
 * calls the same one.
 *
 * ONLY WHAT CHANGED, so the untouched wizard still builds the reference theme exactly.
 */
export function fitToBrand(
  declared: Declarations,
  bases: Bases,
  reference: Bases,
  ramp: Ramp,
  /** What was picked, where the theme derives its own bases from it: dark. */
  colours: Bases = bases,
): Declarations {
  const changed = PALETTE_FAMILIES.filter(
    (family) => colours[family] !== reference[family],
  );
  if (changed.length === 0) return declared;

  try {
    return fitFills(declared, bases, ramp, changed, colours);
  } catch {
    // These bases make no theme at all. Every step reports that where it can be
    // fixed; a throw here would take down the page it is fixed on.
    return declared;
  }
}

/**
 * The colours a dark theme's buttons are painted with: the light ones, unless somebody
 * typed a dark one, which is then what they asked for.
 */
export function darkColours(bases: Bases, darkBases: Bases): Bases {
  const derived = darkBasesOf(bases);
  return Object.fromEntries(
    PALETTE_FAMILIES.map((family) => [
      family,
      darkBases[family] === derived[family] ? bases[family] : darkBases[family],
    ]),
  ) as Bases;
}

/**
 * The design system's declarations with the chosen rule for button text stated in them,
 * which is where the fitting, the verdicts and the exported file all read it.
 */
export function useRuledDeclarations(scheme: Scheme): Declarations {
  const declared = useDeclarations(scheme);
  const { buttonText } = useButtonText();
  return useMemo(
    () => withButtonText(declared, buttonText),
    [declared, buttonText],
  );
}

const FittedContext = createContext<Readonly<
  Record<Scheme, Declarations>
> | null>(null);

/**
 * COMPUTED ONCE, ABOVE EVERY READER. It tries the closest candidates per changed colour and
 * validates each, on every edit: 4 to 13 ms for one colour, measured.
 */
export function FittedDeclarationsProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const declared = useRuledDeclarations('light');
  const declaredDark = useRuledDeclarations('dark');
  const { bases, darkBases, reference } = useBases();
  const { ramps } = useRamp();

  const light = useMemo(
    () => fitToBrand(declared, bases, reference, ramps.light),
    [declared, bases, reference, ramps.light],
  );
  const dark = useMemo(
    () =>
      fitToBrand(
        declaredDark,
        darkBases,
        reference,
        ramps.dark,
        darkColours(bases, darkBases),
      ),
    [declaredDark, darkBases, reference, ramps.dark, bases],
  );
  const fitted = useMemo(() => ({ light, dark }), [light, dark]);

  return (
    <FittedContext.Provider value={fitted}>{children}</FittedContext.Provider>
  );
}

/** One scheme's declarations before any re-pointing by hand. */
export function useStartingDeclarations(scheme: Scheme): Declarations {
  const fitted = useContext(FittedContext);
  if (fitted === null) {
    throw new Error(
      'useStartingDeclarations must be used inside a FittedDeclarationsProvider.',
    );
  }
  return fitted[scheme];
}
