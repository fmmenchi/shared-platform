import {
  fitFills,
  PALETTE_FAMILIES,
  type Bases,
  type Declarations,
  type Ramp,
} from '@fmmenchi/theme';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { useBases } from './bases-store';
import { useDeclarations, type Scheme } from './declarations';
import { useRamp } from './ramp-store';

/**
 * WHERE THE ROLES START FOR THIS BRAND: the design system's own map, with the fills of
 * the colours somebody CHANGED moved to the legal rungs closest to them.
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
): Declarations {
  const changed = PALETTE_FAMILIES.filter(
    (family) => bases[family] !== reference[family],
  );
  if (changed.length === 0) return declared;

  try {
    return fitFills(declared, bases, ramp, changed);
  } catch {
    // These bases make no theme at all. Every step reports that where it can be
    // fixed; a throw here would take down the page it is fixed on.
    return declared;
  }
}

const FittedContext = createContext<Declarations | null>(null);

/**
 * COMPUTED ONCE, ABOVE EVERY READER. It tries a handful of rungs per changed colour and
 * validates each: 3 ms for one colour and 21 ms for all seven, measured, on every edit.
 */
export function FittedDeclarationsProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const declared = useDeclarations('light');
  const { bases, reference } = useBases();
  const ramp = useRamp().ramps.light;

  const fitted = useMemo(
    () => fitToBrand(declared, bases, reference, ramp),
    [declared, bases, reference, ramp],
  );

  return (
    <FittedContext.Provider value={fitted}>{children}</FittedContext.Provider>
  );
}

/**
 * One scheme's declarations before any re-pointing by hand.
 *
 * DARK IS THE STYLESHEET'S OWN: a dark theme derives a base for its own lightness, so
 * the reference's rung already is that base.
 */
export function useStartingDeclarations(scheme: Scheme): Declarations {
  const dark = useDeclarations('dark');
  const light = useContext(FittedContext);
  if (light === null) {
    throw new Error(
      'useStartingDeclarations must be used inside a FittedDeclarationsProvider.',
    );
  }
  return scheme === 'dark' ? dark : light;
}
