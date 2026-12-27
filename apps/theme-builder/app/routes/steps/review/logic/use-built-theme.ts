import { generateTheme, validateTheme } from '@fmmenchi/theme';
import { useMemo } from 'react';

import type { ThemePair } from '../../../../host/theme-host';
import { useBases } from '../../../../shared/state/bases-store';
import {
  useTokensVersion,
  type Scheme,
} from '../../../../shared/state/declarations';
import { useRamp } from '../../../../shared/state/ramp-store';
import { useThemedDeclarations } from '../../../../shared/state/role-overrides';
import { buildThemeFile } from '../../../../shared/logic/theme/theme-file';

export interface Problem {
  readonly scheme: Scheme;
  readonly message: string;
}

export interface BuiltTheme {
  readonly problems: readonly Problem[];
  /** Why there is no theme at all, when these bases do not make one. */
  readonly error: string | null;
  /** Present only when both themes pass: nothing else may be handed over. */
  readonly themes: ThemePair | null;
}

/**
 * Both themes as they stand after steps one to three, and what is wrong with them.
 *
 * Computed here rather than on submit, because it does not depend on the form: the name
 * changes the FILE, never the colours. A person should see the verdict before being
 * asked to name anything.
 */
export function useBuiltTheme(): BuiltTheme {
  const { bases, darkBases } = useBases();
  // THE SHAPE CHOSEN ON STEP TWO, not the reference: the theme handed over has to be
  // the one that was shown.
  const { ramps } = useRamp();
  // THE RE-POINTED ones, or the export would quietly ignore step three.
  const light = useThemedDeclarations('light');
  const dark = useThemedDeclarations('dark');
  const version = useTokensVersion();

  return useMemo(() => {
    try {
      const measure = (
        scheme: Scheme,
        ...of: Parameters<typeof generateTheme>
      ) =>
        validateTheme(generateTheme(...of)).map(({ message }) => ({
          scheme,
          message,
        }));
      const problems = [
        ...measure('light', light, bases, ramps.light),
        ...measure('dark', dark, darkBases, ramps.dark),
      ];
      if (problems.length > 0) return { problems, error: null, themes: null };

      return {
        problems,
        error: null,
        themes: {
          light: buildThemeFile(light, bases, ramps.light, version),
          dark: buildThemeFile(dark, darkBases, ramps.dark, version),
        },
      };
    } catch (error) {
      return { problems: [], error: (error as Error).message, themes: null };
    }
  }, [light, dark, bases, darkBases, ramps, version]);
}
