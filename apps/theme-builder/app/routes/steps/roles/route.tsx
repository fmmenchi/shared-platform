import { Alert } from '@fmmenchi/ui/alert';
import { Button } from '@fmmenchi/ui/button';
import { Heading } from '@fmmenchi/ui/heading';
import { Link } from 'react-router';

import { Cluster } from '../../../shared/components/layout/cluster';
import { Prose } from '../../../shared/components/layout/prose';
import { Stack } from '../../../shared/components/layout/stack';
import { RoleGroupSection } from './components/role-group-section';
import {
  ROLE_GROUPS,
  UNGROUPED_PAIRS,
} from '../../../shared/logic/theme/role-groups';
import { RolesStatus } from './components/roles-status';
import { useRoleVerdict } from './logic/use-role-verdict';
import { useBases } from '../../../shared/state/bases-store';
import { useEditingScheme } from '../../../shared/logic/url/editing-scheme';
import { useRamp } from '../../../shared/state/ramp-store';
import { useThemedDeclarations } from '../../../shared/state/role-overrides';
import { useStartingDeclarations } from '../../../shared/state/fitted-declarations';
import { useStepLink } from '../../../shared/logic/url/use-step-link';

/**
 * STEP THREE — what each pairing guarantees, and the knob under it.
 *
 * IT WAS A FLAT TABLE OF 84 ROWS and that was wrong twice. Read-only first, which
 * made the step pointless — being able to change the semantic colours is the whole
 * reason it exists. Then changeable but undifferentiated: 84 rows in one list, where
 * nothing said which roles belonged together and nothing said what a role was FOR.
 *
 * A ROLE'S PURPOSE IS THE PAIRING IT APPEARS IN. `primary` exists to be a fill that
 * `primary-foreground` sits on, and the only interesting question about re-pointing
 * it is whether that pair still clears its floor. So the pairs are the subject here
 * and the roles are the controls: each declared pair gets a row with a REAL sample —
 * the foreground's text on the background's fill — its measured ratio and the floor
 * it must clear.
 *
 * THE RATIO IS THE SAME FUNCTION THE GATE USES. `validateTheme` computes it with
 * culori's `wcagContrast`, and so does this — the same call, not a second
 * implementation. The floors come from `CONTRAST_PAIRS`, so a pair added to the
 * contract appears here with no edit. What is shown is therefore what CI will say,
 * and `roles.spec.ts` asserts the two agree.
 *
 * GROUPED BY THE CONTRACT'S OWN PARTITION — see `role-groups.ts`. Not by categories
 * invented here, which would need keeping in step with a contract that already has
 * them.
 *
 * ONE THEME AT A TIME, and each is entirely its own — its overrides, its rung options,
 * its measured ratios. Dark's `-subtle` is the 1400 against a light foreground, light's
 * is the 50 against a dark one, and the two scales do not have the same steps.
 */
export default function Roles() {
  const [scheme] = useEditingScheme();
  const stepLink = useStepLink();
  const { bases, darkBases } = useBases();
  const { ramps } = useRamp();
  const verdict = useRoleVerdict(
    useThemedDeclarations(scheme),
    useStartingDeclarations(scheme),
    scheme === 'dark' ? darkBases : bases,
    ramps[scheme],
  );

  return (
    <Stack as="section">
      <Heading level={2}>Semantic roles</Heading>

      <Prose>
        A role exists to be one half of a pairing: a fill something sits on, or
        the something. Each pair below shows a real sample, the contrast it
        measures and the floor it has to clear — the same numbers CI checks.
        Move a role to another rung and watch its pairs move with it.
      </Prose>

      <Stack as="section" gap="l">
        <RolesStatus scheme={scheme} violations={verdict.violations} />

        {ROLE_GROUPS.map((group) => (
          <RoleGroupSection
            key={group.title}
            group={group}
            scheme={scheme}
            verdict={verdict}
          />
        ))}

        {UNGROUPED_PAIRS.length > 0 && (
          <Alert variant="error">
            {UNGROUPED_PAIRS.length} declared pairs belong to no group — the
            grouping has fallen out of step with the contract.
          </Alert>
        )}

        <Cluster>
          <Button as={Link} to={stepLink('palette')} variant="secondary">
            Back to the palette
          </Button>
          <Button as={Link} to={stepLink('shape')}>
            Continue to the shape
          </Button>
        </Cluster>
      </Stack>
    </Stack>
  );
}
