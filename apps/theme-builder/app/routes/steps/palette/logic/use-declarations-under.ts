import type { Declarations, Ramp } from '@fmmenchi/theme';
import { useCallback } from 'react';

import { useBases } from '../../../../shared/state/bases-store';
import type { Scheme } from '../../../../shared/state/declarations';
import {
  darkColours,
  fitToBrand,
  useRuledDeclarations,
} from '../../../../shared/state/fitted-declarations';
import {
  repoint,
  useRoleOverrides,
} from '../../../../shared/state/role-overrides';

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
  const declared = useRuledDeclarations(scheme);
  const { bases, darkBases, reference } = useBases();
  const { overrides } = useRoleOverrides(scheme);

  return useCallback(
    (ramp) =>
      repoint(
        scheme === 'dark'
          ? fitToBrand(
              declared,
              darkBases,
              reference,
              ramp,
              darkColours(bases, darkBases),
            )
          : fitToBrand(declared, bases, reference, ramp),
        overrides,
      ),
    [scheme, declared, bases, darkBases, reference, overrides],
  );
}
