import { Heading } from '@fmmenchi/ui/heading';

import { Stack } from '../../../../shared/components/layout/stack';
import type { Scheme } from '../../../../shared/state/declarations';
import { PairsTable } from './pairs-table';
import type { ROLE_GROUPS } from '../../../../shared/logic/theme/role-groups';
import { RoleFields } from './role-fields';
import type { RoleVerdict } from '../logic/use-role-verdict';

const MUTED = { color: 'var(--fm-color-muted-foreground)' } as const;

/** One family of roles: what it is for, its pairs measured, and where each points. */
export function RoleGroupSection({
  group,
  scheme,
  verdict,
}: {
  readonly group: (typeof ROLE_GROUPS)[number];
  readonly scheme: Scheme;
  readonly verdict: RoleVerdict;
}) {
  return (
    <Stack as="section" gap="s">
      <Heading level={3}>{group.title}</Heading>
      <p style={{ ...MUTED, maxWidth: 'var(--fm-size-prose)' }}>{group.note}</p>

      {group.pairs.length === 0 ? (
        <p style={MUTED}>
          No pairing is declared on these as a background — they are used as
          foregrounds, borders or fills elsewhere.
        </p>
      ) : (
        <PairsTable pairs={group.pairs} verdict={verdict} />
      )}

      <RoleFields scheme={scheme} roles={group.roles} verdict={verdict} />
    </Stack>
  );
}
