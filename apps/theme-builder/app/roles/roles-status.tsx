import { Alert } from '@fmmenchi/ui/alert';
import { Button } from '@fmmenchi/ui/button';

import { Cluster } from '../components/cluster';
import { Stack } from '../components/stack';
import type { Scheme } from '../wizard/declarations';
import { useRoleOverrides } from '../wizard/role-overrides';

/** How far this theme is from the default map, and whether it still passes. */
export function RolesStatus({
  scheme,
  violations,
}: {
  readonly scheme: Scheme;
  readonly violations: number;
}) {
  const { count, reset } = useRoleOverrides(scheme);

  return (
    <Stack>
      <Cluster>
        <span style={{ color: 'var(--fm-color-muted-foreground)' }}>
          {count === 0
            ? 'Every role is on the design system’s default rung.'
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
