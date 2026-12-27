import type { Declarations, Ramp } from '@fmmenchi/theme';
import { useCallback } from 'react';

import { useBases } from '../../../../state/stores/bases-store';
import {
  useDeclarations,
  type Scheme,
} from '../../../../state/stores/declarations';
import { fitToBrand } from '../../../../state/stores/fitted-declarations';
import {
  repoint,
  useRoleOverrides,
} from '../../../../state/stores/role-overrides';

/**
 * What the roles would point at under a ramp NOT CHOSEN YET.
 *
 * Moving the end re-spaces the rungs, so the fills are fitted again: probing with the
 * current fit would judge a theme that choosing the option does not produce. A person's
 * re-pointings go over it, so walking back from step three is judged on what they have.
 */
export function useDeclarationsUnder(
  scheme: Scheme,
): (ramp: Ramp) => Declarations {
  const declared = useDeclarations(scheme);
  const { bases, reference } = useBases();
  const { overrides } = useRoleOverrides(scheme);

  return useCallback(
    (ramp) =>
      repoint(
        scheme === 'dark'
          ? declared
          : fitToBrand(declared, bases, reference, ramp),
        overrides,
      ),
    [scheme, declared, bases, reference, overrides],
  );
}
