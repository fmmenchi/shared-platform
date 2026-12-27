import { generateTheme } from '@fmmenchi/theme';
import { formatHex } from 'culori';
import { useMemo } from 'react';

import { useBases } from '../../../shared/state/bases-store';
import { useRamp } from '../../../shared/state/ramp-store';
import { useThemedDeclarations } from '../../../shared/state/role-overrides';
import { SIMPLE_FAMILIES } from './simple-families';

export interface RenderedColour {
  readonly family: (typeof SIMPLE_FAMILIES)[number];
  readonly picked: string;
  readonly light: string;
  readonly dark: string;
}

/** What each CHANGED colour became in the two themes, as `--primary` reports it. */
export function useRenderedColours(): readonly RenderedColour[] {
  const { bases, darkBases, reference } = useBases();
  const { ramps } = useRamp();
  const light = useThemedDeclarations('light');
  const dark = useThemedDeclarations('dark');

  return useMemo(() => {
    try {
      const lightTheme = generateTheme(light, bases, ramps.light);
      const darkTheme = generateTheme(dark, darkBases, ramps.dark);
      const hex = (colour: string) => formatHex(colour) ?? colour;

      // In these three the fill's role has the family's own name.
      return SIMPLE_FAMILIES.filter(
        (family) => bases[family] !== reference[family],
      ).map((family) => ({
        family,
        picked: bases[family],
        light: hex(lightTheme[family]),
        dark: hex(darkTheme[family]),
      }));
    } catch {
      // No theme at all: the page says so with the validator's own words.
      return [];
    }
  }, [bases, darkBases, reference, ramps, light, dark]);
}
