import type { ReactNode } from 'react';

import { currentHost } from '../../../host/current-host';
import type { ThemePair } from '../../../host/theme-host';
import { DownloadTheme } from './download-theme';
import { InstallTheme } from './install-theme';

/** The ending both modes share: back to the generator, or two files to download. */
export function HandOver({
  themes,
  children,
}: {
  /** `null` while the theme does not pass: nothing else may be handed over. */
  readonly themes: ThemePair | null;
  /** What sits beside the main button. */
  readonly children?: ReactNode;
}) {
  const host = currentHost();
  const Ending = host.kind === 'generator' ? InstallTheme : DownloadTheme;

  return (
    <Ending host={host} themes={themes}>
      {children}
    </Ending>
  );
}
