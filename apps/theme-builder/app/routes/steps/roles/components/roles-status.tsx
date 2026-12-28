import { Alert } from '@fmmenchi/ui/alert';
import { Button } from '@fmmenchi/ui/button';

import { Cluster } from '../../../../shared/components/layout/cluster';
import { Stack } from '../../../../shared/components/layout/stack';
import {
  useDeclarations,
  type Scheme,
} from '../../../../shared/state/declarations';
import { useStartingDeclarations } from '../../../../shared/state/fitted-declarations';
import { useRoleOverrides } from '../../../../shared/state/role-overrides';

/** How far this theme is from the default map, and whether it still passes. */
export function RolesStatus({
  scheme,
  violations,
}: {
  readonly scheme: Scheme;
  readonly violations: number;
}) {
  const { count, reset } = useRoleOverrides(scheme);
  const pristine = useDeclarations(scheme);
  const starting = useStartingDeclarations(scheme);
  const fitted = [...starting].some(
    ([name, value]) => pristine.get(name) !== value,
  );

  return (
    <Stack>
      <Cluster>
        <span style={{ color: 'var(--fm-color-muted-foreground)' }}>
          {count === 0
            ? fitted
              ? 'Your colours are on the buttons, or the closest the contract allows, and their marks on the closest rung that shows on the page. Every other role is on the design system’s default.'
              : 'Every role is on the design system’s default rung.'
            : `${count} role${count === 1 ? '' : 's'} re-pointed.`}
        </span>
        {count > 0 && (
          <Button variant="secondary" onClick={reset}>
            Put them all back
          </Button>
        )}
      </Cluster>

      {violations > 0 && (
        <Alert variant="error">
          {violations} pair{violations === 1 ? '' : 's'} below the floor. The
          export step refuses to hand over a theme that does not pass — the
          failing rows are marked below.
        </Alert>
      )}
    </Stack>
  );
}
