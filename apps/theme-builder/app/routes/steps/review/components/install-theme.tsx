import { Alert } from '@fmmenchi/ui/alert';
import { Button } from '@fmmenchi/ui/button';
import { useState } from 'react';

import { Cluster } from '../../../../shared/components/layout/cluster';
import { Prose } from '../../../../shared/components/layout/prose';
import type {
  Delivery,
  ThemeHost,
  ThemePair,
} from '../../../../host/theme-host';
import { BackToRoles } from './back-to-roles';

type Progress = Delivery | { readonly status: 'idle' | 'sending' };

/**
 * The hosted ending: hand both themes back to the generator that is waiting.
 *
 * IT SAYS "ACCEPTED", NOT "WRITTEN". The generator writes after this page has its answer
 * — and under `--dry-run` it writes nothing — so the terminal is where that is reported.
 */
export function InstallTheme({
  host,
  themes,
}: {
  readonly host: ThemeHost;
  readonly themes: ThemePair | null;
}) {
  const [progress, setProgress] = useState<Progress>({ status: 'idle' });

  const install = async (pair: ThemePair) => {
    setProgress({ status: 'sending' });
    try {
      setProgress(await host.deliver('', pair));
    } catch (error) {
      setProgress({ status: 'refused', problems: [(error as Error).message] });
    }
  };

  if (progress.status === 'delivered') {
    return (
      <Alert variant="success">
        <strong>The generator has your theme.</strong> It finishes in the
        terminal you started it from; this tab can be closed.
      </Alert>
    );
  }

  return (
    <>
      <Prose>
        The generator is waiting for this theme. It checks light and dark again
        on the tokens you have installed, and writes them into your project.
      </Prose>

      {progress.status === 'refused' && (
        <Alert variant="error">
          <p>The generator did not take it:</p>
          <ul>
            {progress.problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </Alert>
      )}

      <Cluster>
        <Button
          disabled={themes === null || progress.status === 'sending'}
          onClick={() => themes && void install(themes)}
        >
          Install the theme
        </Button>
        <BackToRoles />
      </Cluster>
    </>
  );
}
