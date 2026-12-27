import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@fmmenchi/ui/button';
import { Fieldset } from '@fmmenchi/ui/fieldset';
import { FieldsetContent } from '@fmmenchi/ui/fieldset-content';
import { FieldsetLegend } from '@fmmenchi/ui/fieldset-legend';
import { FormErrorSummary } from '@fmmenchi/ui/form-error-summary';
import { FormInput } from '@fmmenchi/ui/form-input';
import { RhfForm } from '@fmmenchi/ui-form-ports/react-hook-form';
import { useState } from 'react';

import { Cluster } from '../../../../shared/components/layout/cluster';
import { Prose } from '../../../../shared/components/layout/prose';
import type { ThemeHost, ThemePair } from '../../../../host/theme-host';
import { BackToRoles } from './back-to-roles';
import { exportSchema, type ExportValues } from '../logic/export.schema';
import { InstallCommand } from './install-command';

/** The standalone ending: name the theme, take two files, run the generator on them. */
export function DownloadTheme({
  host,
  themes,
}: {
  readonly host: ThemeHost;
  readonly themes: ThemePair | null;
}) {
  const [downloaded, setDownloaded] = useState<string | null>(null);

  return (
    <>
      <Prose>
        <strong>Two files, one per theme.</strong> The generator writes one{' '}
        <code>[data-theme]</code> block per run and light and dark ARE two
        blocks, so the handoff is two files and two commands — and the dark one
        carries its own seven bases, its own seventeen rungs and its own role
        map, because a dark theme is not the light one inverted.
      </Prose>

      <Prose>
        Each file carries <strong>declarations at every layer</strong> — the
        bases, every rung the ramp places under them, and every role still
        pointing at a rung — rather than the 84 finished colours. A file of
        finished colours is a photograph of a theme: the same pixels, with
        nothing left to recompute when somebody changes one base or re-points
        one role.
      </Prose>

      <RhfForm<ExportValues>
        options={{
          defaultValues: { name: 'acme' },
          resolver: zodResolver(exportSchema),
        }}
        onSubmit={async ({ name }) => {
          if (themes === null) return;
          await host.deliver(name, themes);
          setDownloaded(name);
        }}
        style={{ display: 'grid', gap: 'var(--fm-space-stack-m)' }}
      >
        <FormErrorSummary labelFor={(name) => name} />

        <Fieldset>
          <FieldsetLegend>The theme to hand over</FieldsetLegend>
          <FieldsetContent>
            <FormInput
              name="name"
              label="Theme name"
              hint="Becomes the data-theme value and the file name. Lowercase, digits and dashes."
            />
          </FieldsetContent>
        </Fieldset>

        <Cluster>
          <Button type="submit" disabled={themes === null}>
            Download both theme files
          </Button>
          <BackToRoles />
        </Cluster>
      </RhfForm>

      {downloaded !== null && <InstallCommand name={downloaded} />}
    </>
  );
}
