import { readRamp } from '@fmmenchi/theme';
import { useMemo, type ReactNode } from 'react';

import { basesOf } from '../logic/theme/bases';
import { BasesProvider } from './bases-store';
import { ButtonTextProvider } from './button-text-store';
import {
  DeclarationsProvider,
  hydrateDeclarations,
  type SerializedDeclarations,
} from './declarations';
import { FittedDeclarationsProvider } from './fitted-declarations';
import { FontsProvider } from './fonts-store';
import { RadiusProvider } from './radius-store';
import { RampProvider } from './ramp-store';
import { RoleOverridesProvider } from './role-overrides';

/**
 * Every store the wizard keeps, above every route because all of them outlive a step
 * — and above `AppLayout` because the preview rail is one of its regions and reads
 * them too.
 *
 * EVERY DEFAULT COMES OUT OF THE DECLARATIONS: the bases the form opens on and the ramp
 * it re-spaces are read from the stylesheet in front of it, so the same app is right
 * for our tokens and for whatever version a person has installed.
 */
export function WizardStores({
  declarations: serialized,
  children,
}: {
  readonly declarations: SerializedDeclarations;
  readonly children: ReactNode;
}) {
  const declarations = useMemo(
    () => hydrateDeclarations(serialized),
    [serialized],
  );
  const bases = useMemo(() => basesOf(declarations.light), [declarations]);
  const ramps = useMemo(
    () => ({
      light: readRamp(declarations.light),
      dark: readRamp(declarations.dark),
    }),
    [declarations],
  );

  return (
    <DeclarationsProvider declarations={declarations}>
      <BasesProvider reference={bases}>
        <RampProvider reference={ramps}>
          <ButtonTextProvider>
            <FittedDeclarationsProvider>
              <RadiusProvider>
                <FontsProvider>
                  <RoleOverridesProvider>{children}</RoleOverridesProvider>
                </FontsProvider>
              </RadiusProvider>
            </FittedDeclarationsProvider>
          </ButtonTextProvider>
        </RampProvider>
      </BasesProvider>
    </DeclarationsProvider>
  );
}
