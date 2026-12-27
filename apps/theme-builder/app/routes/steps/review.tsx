import { Heading } from '@fmmenchi/ui/heading';

import { Stack } from '../../components/stack';
import { currentHost } from '../../host/current-host';
import { DownloadTheme } from '../../review/download-theme';
import { InstallTheme } from '../../review/install-theme';
import { useBuiltTheme } from '../../review/use-built-theme';
import { VerdictAlert } from '../../review/verdict-alert';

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
  const host = currentHost();
  const HandOver = host.kind === 'generator' ? InstallTheme : DownloadTheme;

  return (
    <Stack as="section">
      <Heading level={2}>Review and export</Heading>
      <VerdictAlert {...built} />
      <HandOver host={host} themes={built.themes} />
    </Stack>
  );
}
