import {
  COLOR_ROLES,
  completeTheme,
  toTheme,
  type Bases,
} from '@fmmenchi/theme';
import { act, render } from '@testing-library/react';
import { differenceEuclidean } from 'culori';
import { beforeEach, describe, expect, it } from 'vitest';

import { useBuiltTheme } from '../app/shared/state/use-built-theme';
import { useBases } from '../app/shared/state/bases-store';
import { hydrateDeclarations } from '../app/shared/state/declarations';
import { readDeclarations } from '../app/shared/logic/theme/declarations.server';
import { useRoleOverrides } from '../app/shared/state/role-overrides';
import { WizardStores } from '../app/shared/state/wizard-stores';
import { REFERENCE_BASES } from './reference';

/**
 * ONE COLOUR, ONE THEME, whichever way it is given (ADR-0033 §2). The wizard kept
 * `primary` on the reference's rung while `--primary` fitted it, so a coral was burgundy
 * in one and coral in the other.
 */
const serialized = readDeclarations();
const reference = hydrateDeclarations(serialized);

interface Wizard {
  bases: ReturnType<typeof useBases>;
  light: ReturnType<typeof useRoleOverrides>;
  built: ReturnType<typeof useBuiltTheme>;
}

/** The wizard's own stores, and what they hold after the last render. */
function openWizard(): () => Wizard {
  const seen: { current: Wizard | null } = { current: null };

  function Probe() {
    seen.current = {
      bases: useBases(),
      light: useRoleOverrides('light'),
      built: useBuiltTheme(),
    };
    return null;
  }

  render(
    <WizardStores declarations={serialized}>
      <Probe />
    </WizardStores>,
  );

  return () => {
    if (!seen.current) throw new Error('The probe never rendered.');
    return seen.current;
  };
}

let wizard: () => Wizard;
beforeEach(() => {
  wizard = openWizard();
});

const pick = (colours: Partial<Bases>) =>
  act(() => wizard().bases.setBases({ ...REFERENCE_BASES, ...colours }));
const role = (name: string) =>
  wizard().built.themes?.light.declarations[`--fm-color-${name}`];

describe('the roles the wizard starts from', () => {
  it.each([
    ['violet', { primary: '#635bff' }],
    ['coral', { primary: '#ff5a5f' }],
    ['yellow', { primary: '#ffd400' }],
    ['two colours', { primary: '#1db954', accent: '#ff5a5f' }],
  ])('point where the generator’s simple mode points them: %s', (_, picked) => {
    pick(picked);

    const { light, dark } = completeTheme(reference, picked);
    for (const [scheme, expected] of Object.entries({ light, dark })) {
      // As colour: the wizard's bases are hex, and rounding to one moves a dark role by
      // less than anybody can see.
      const roles = (declarations: Record<string, string> = {}) =>
        COLOR_ROLES.map((name) => {
          const theme = toTheme(new Map(Object.entries(declarations)));
          return [name, theme[name]] as const;
        });
      const built = wizard().built.themes?.[scheme as 'light' | 'dark'];
      const theirs = roles(expected.declarations);
      const apart = roles(built?.declarations).filter(
        ([, colour], index) =>
          differenceEuclidean('oklab')(colour, theirs[index]?.[1] ?? '') >
          0.003,
      );
      expect(apart).toEqual([]);
    }
  });

  it('are the design system’s own until a colour changes, and again after a reset', () => {
    const shipped = reference.light.get('--fm-color-primary');
    expect(role('primary')).toBe(shipped);

    pick({ primary: '#ff5a5f' });
    expect(role('primary')).not.toBe(shipped);

    act(() => wizard().bases.reset());
    expect(role('primary')).toBe(shipped);
  });

  it('give way to a rung chosen by hand, and keep it when the colour moves', () => {
    pick({ primary: '#ff5a5f' });
    act(() =>
      wizard().light.setOverride('primary', 'var(--fm-palette-primary-800)'),
    );
    pick({ primary: '#635bff' });

    expect(wizard().light.overrides['--fm-color-primary']).toBe(
      'var(--fm-palette-primary-800)',
    );
  });
});
