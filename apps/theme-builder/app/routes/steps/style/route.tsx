import { Button } from '@fmmenchi/ui/button';
import { Heading } from '@fmmenchi/ui/heading';
import { Link } from 'react-router';

import { ButtonTextChoice } from '../../../shared/components/choices/button-text-choice';
import { FontChoice } from '../../../shared/components/choices/font-choice';
import { RadiusChoice } from '../../../shared/components/choices/radius-choice';
import { Cluster } from '../../../shared/components/layout/cluster';
import { Prose } from '../../../shared/components/layout/prose';
import { Stack } from '../../../shared/components/layout/stack';
import { useStepLink } from '../../../shared/logic/url/use-step-link';

/**
 * STEP FOUR — what a theme carries besides its colours.
 *
 * Asked ONCE for both themes, which is why it is not on the colours step: there it sat
 * under a light/dark switch that did not govern it.
 */
export default function Style() {
  const stepLink = useStepLink();

  return (
    <Stack as="section">
      <Heading level={2}>Style</Heading>
      <Prose>
        The text on buttons, the corners and the fonts. One choice for the light
        and the dark theme.
      </Prose>
      <ButtonTextChoice />
      <RadiusChoice />
      <FontChoice />
      <Cluster>
        <Button as={Link} to={stepLink('roles')} variant="secondary">
          Back to the roles
        </Button>
        <Button as={Link} to={stepLink('review')}>
          Review and export
        </Button>
      </Cluster>
    </Stack>
  );
}
