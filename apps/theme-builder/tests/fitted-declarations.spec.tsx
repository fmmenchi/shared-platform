import { completeTheme, type Bases } from '@fmmenchi/theme';
import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useBuiltTheme } from '../app/routes/steps/review/use-built-theme';
import { useBases } from '../app/state/bases-store';
import { hydrateDeclarations } from '../app/state/declarations';
import { readDeclarations } from '../app/state/declarations.server';
import { useRoleOverrides } from '../app/state/role-overrides';
import { WizardStores } from '../app/state/wizard-stores';
import { REFERENCE_BASES } from './reference';

/**
 * ONE COLOUR, ONE THEME, whichever way it is given (ADR-0033 §2). The wizard kept
 * `primary` on the reference's rung while `--primary` fitted it, so a coral was burgundy
 * in one and coral in the other.
 */
const serialized = readDeclarations();
const reference = hydrateDeclarations(serialized);

let wizard: {
  bases: ReturnType<typeof useBases>;
  light: ReturnType<typeof useRoleOverrides>;
  built: ReturnType<typeof useBuiltTheme>;
};

function Probe() {
  wizard = {
    bases: useBases(),
    light: useRoleOverrides('light'),
    built: useBuiltTheme(),
  };
  return null;
}

const pick = (colours: Partial<Bases>) =>
  act(() => wizard.bases.setBases({ ...REFERENCE_BASES, ...colours }));
const role = (name: string) =>
  wizard.built.themes?.light.declarations[`--fm-color-${name}`];

beforeEach(() => {
  render(
    <WizardStores declarations={serialized}>
      <Probe />
    </WizardStores>,
  );
});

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
      const roles = (declarations: Record<string, string> = {}) =>
        Object.entries(declarations).filter(([name]) =>
          name.startsWith('--fm-color-'),
        );
      const built = wizard.built.themes?.[scheme as 'light' | 'dark'];
      expect(roles(built?.declarations)).toEqual(roles(expected.declarations));
    }
  });

  it('are the design system’s own until a colour changes, and again after a reset', () => {
    const shipped = reference.light.get('--fm-color-primary');
    expect(role('primary')).toBe(shipped);

    pick({ primary: '#ff5a5f' });
    expect(role('primary')).not.toBe(shipped);

    act(() => wizard.bases.reset());
    expect(role('primary')).toBe(shipped);
  });

  it('give way to a rung chosen by hand, and keep it when the colour moves', () => {
    pick({ primary: '#ff5a5f' });
    act(() =>
      wizard.light.setOverride('primary', 'var(--fm-palette-primary-800)'),
    );
    pick({ primary: '#635bff' });

    expect(wizard.light.overrides['--fm-color-primary']).toBe(
      'var(--fm-palette-primary-800)',
    );
  });
});
