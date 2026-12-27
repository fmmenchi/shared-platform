import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@fmmenchi/ui/button';
import { Fieldset } from '@fmmenchi/ui/fieldset';
import { FieldsetContent } from '@fmmenchi/ui/fieldset-content';
import { FieldsetLegend } from '@fmmenchi/ui/fieldset-legend';
import { FormErrorSummary } from '@fmmenchi/ui/form-error-summary';
import { FormInput } from '@fmmenchi/ui/form-input';
import { RhfForm } from '@fmmenchi/ui-form-ports/react-hook-form';
import { useState, type ReactNode } from 'react';

import { Cluster } from '../layout/cluster';
import type { ThemeHost, ThemePair } from '../../../host/theme-host';
import { exportSchema, type ExportValues } from './export.schema';
import { InstallCommand } from './install-command';

/** The standalone ending: name the theme, take two files, run the generator on them. */
export function DownloadTheme({
  host,
  themes,
  children,
}: {
  readonly host: ThemeHost;
  readonly themes: ThemePair | null;
  readonly children?: ReactNode;
}) {
  const [downloaded, setDownloaded] = useState<string | null>(null);

  return (
    <>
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
          {children}
        </Cluster>
      </RhfForm>

      {downloaded !== null && <InstallCommand name={downloaded} />}
    </>
  );
}
