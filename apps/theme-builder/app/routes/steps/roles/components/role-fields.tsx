import { colorVar, type ColorRole } from '@fmmenchi/theme';

import {
  useDeclarations,
  type Scheme,
} from '../../../../shared/state/declarations';
import {
  useRoleOverrides,
  useThemedDeclarations,
} from '../../../../shared/state/role-overrides';
import { useStartingDeclarations } from '../../../../shared/state/fitted-declarations';
import { RoleField } from './role-field';
import type { RungOption } from './rung-menu';
import {
  homeFamilyOf,
  orderRungOptions,
  useRungOptions,
} from '../logic/rung-options';
import type { RoleVerdict } from '../logic/use-role-verdict';

/**
 * One combobox per role: where it points, and everywhere it could.
 *
 * EVERYWHERE, IN THE ORDER THIS ROLE READS IT. The menu offers every family — a role
 * legitimately points outside its own, every `-foreground` being `neutral-0` — but it
 * used to list them alphabetically, so `primary`'s own rungs sat under `accent`,
 * `info`, `negative` and `neutral`. `orderRungOptions` puts the family the role starts
 * in first and `neutral` second; nothing is filtered. "Starts in" is read off
 * `pristine`, the design system's declaration, so re-pointing a role does not
 * reshuffle the menu under the choice just made.
 */
export function RoleFields({
  scheme,
  roles,
  verdict: { theme, startingTheme, palette },
}: {
  readonly scheme: Scheme;
  readonly roles: readonly ColorRole[];
  readonly verdict: RoleVerdict;
}) {
  const declared = useThemedDeclarations(scheme);
  const pristine = useDeclarations(scheme);
  const starting = useStartingDeclarations(scheme);
  const { overrides, setOverride } = useRoleOverrides(scheme);
  const families = useRungOptions(scheme);

  const optionsFor = (role: ColorRole): RungOption[] =>
    orderRungOptions(
      families,
      homeFamilyOf(pristine.get(colorVar(role))),
    ).flatMap(([family, steps]) =>
      steps.map((step) => {
        const token = `--fm-palette-${family}-${step}`;
        const generated: Partial<Record<string, Record<number, string>>> =
          palette;
        return {
          token,
          label: `${family}-${step}`,
          // TWO SOURCES, because the rungs have two origins. The seven brand
          // families are GENERATED from the bases somebody is editing. `neutral` is
          // not even a `PALETTE_FAMILIES` member — it is stated outright in
          // `vars.css`. Reading only the palette left all 35 neutral rungs as empty
          // outlines in a menu whose whole point is showing the colour.
          colour: generated[family]?.[Number(step)] ?? pristine.get(token),
        };
      }),
    );

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(19rem, 1fr))',
        gap: 'var(--fm-space-inline-s) var(--fm-space-inline-m)',
      }}
    >
      {roles.map((role) => (
        <RoleField
          key={role}
          role={role}
          colour={theme[role]}
          declaration={declared.get(colorVar(role)) ?? ''}
          start={{
            declaration: starting.get(colorVar(role)) ?? '',
            colour: startingTheme[role],
          }}
          options={optionsFor(role)}
          overridden={overrides[colorVar(role)] !== undefined}
          onPoint={(declaration) => setOverride(role, declaration)}
        />
      ))}
    </div>
  );
}
