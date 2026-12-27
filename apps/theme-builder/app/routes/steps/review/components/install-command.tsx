import { Heading } from '@fmmenchi/ui/heading';

import { Prose } from '../../../../shared/components/layout/prose';
import { Stack } from '../../../../shared/components/layout/stack';

const commandFor = (name: string, scheme: 'light' | 'dark') =>
  `npx nx g @fmmenchi/nx-theme-generator:theme ${name} \\
  --project=<your-app> \\
  --scheme=${scheme} \\
  --from=./${name}.theme.json`;

/** What to run with the two files that were just downloaded. */
export function InstallCommand({ name }: { readonly name: string }) {
  return (
    <Stack gap="s">
      <Heading level={3}>Now install it</Heading>
      <Prose>
        Run this where <code>@fmmenchi/tokens</code> is installed. The generator
        validates the declarations before writing anything, and wires a{' '}
        <code>validate-themes</code> target so the same check runs in your CI.
      </Prose>
      {/* WRAPPED ACROSS LINES, with the continuations a shell understands: on one
          line the part a person most needs, `--from`, was off the right edge. */}
      <pre
        style={{
          overflowX: 'auto',
          padding: 'var(--fm-space-inset-m)',
          background: 'var(--fm-color-muted)',
          borderRadius: 'var(--fm-radius-md)',
        }}
      >
        <code>
          {`${commandFor(name, 'light')}\n\n${commandFor(`${name}-dark`, 'dark')}`}
        </code>
      </pre>
    </Stack>
  );
}
