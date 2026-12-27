import { Heading } from '@fmmenchi/ui/heading';

import { Stack } from '../../../shared/components/layout/stack';
import { HandOver } from '../../../shared/components/hand-over/hand-over';
import { AboutTheFiles } from './components/about-the-files';
import { BackToRoles } from './components/back-to-roles';
import { useBuiltTheme } from '../../../shared/state/use-built-theme';
import { VerdictAlert } from '../../../shared/components/hand-over/verdict-alert';

/**
 * STEP FOUR — read what the theme measures, then hand it over.
 *
 * THE WIZARD'S JOB ENDS AT THE DECLARATIONS. Writing a theme is the GENERATOR's job,
 * whether it is waiting for this page or run later on the file. So there is no CSS
 * written here: a second renderer for the same bytes could differ from the one installed
 * in somebody's repo, with nothing failing.
 *
 * WHAT IS SHOWN BEFORE IT IS OFFERED is the validator's verdict on the real theme, not
 * a summary of the form. A wizard that hands over a theme it never measured is asking a
 * person to find out from CI.
 */
export default function Review() {
  const built = useBuiltTheme();

  return (
    <Stack as="section">
      <Heading level={2}>Review and export</Heading>
      <VerdictAlert {...built} />
      <AboutTheFiles />
      <HandOver themes={built.themes}>
        <BackToRoles />
      </HandOver>
    </Stack>
  );
}
