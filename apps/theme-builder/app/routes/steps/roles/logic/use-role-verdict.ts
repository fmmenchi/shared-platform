import {
  generatePalette,
  generateTheme,
  validateTheme,
  type Bases,
  type Declarations,
  type Ramp,
} from '@fmmenchi/theme';
import { useMemo } from 'react';

type Palette = ReturnType<typeof generatePalette>;

export interface RoleVerdict {
  /** Every role's colour, or nothing when these bases do not make a theme. */
  readonly theme: Readonly<Record<string, string>>;
  /**
   * EVERY RUNG'S COLOUR, so the menu can show them and not just name them.
   *
   * Computed rather than read off a `var()`: this step is the wizard's CHROME, which
   * renders on the reference theme, so `var(--fm-palette-secondary-600)` here would
   * paint the design system's blue and not the secondary somebody is building. The
   * swatch beside each role already resolves this way; the menu now does too.
   *
   * The same `try` as the theme above, for the same reason — `generatePalette` throws
   * on a base that is not a colour, which is a hole the earlier steps report, and a
   * throw here would take down the page where a person would go to fix it.
   */
  readonly palette: Partial<Palette>;
  /** The failing pairs, as `background × foreground`. */
  readonly failing: ReadonlySet<string>;
  readonly violations: number;
}

/** What one theme measures, computed with the functions CI runs. */
export function useRoleVerdict(
  declared: Declarations,
  bases: Bases,
  ramp: Ramp,
): RoleVerdict {
  return useMemo(() => {
    try {
      const theme = generateTheme(declared, bases, ramp);
      const violations = validateTheme(theme);
      return {
        theme,
        palette: generatePalette(bases, ramp),
        failing: new Set(
          violations.flatMap(({ pair }) => (pair ? [pair.join(' × ')] : [])),
        ),
        violations: violations.length,
      };
    } catch {
      // A hole the earlier steps report in detail. The groups still render, because
      // this is where a person would fix it.
      return { theme: {}, palette: {}, failing: new Set(), violations: 0 };
    }
  }, [declared, bases, ramp]);
}
