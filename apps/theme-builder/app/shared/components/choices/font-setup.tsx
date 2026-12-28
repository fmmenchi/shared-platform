import type { Fonts } from '@fmmenchi/theme';

import { packageOf, WEIGHTS } from '../../logic/theme/font-catalogue';
import { Prose } from '../layout/prose';
import { Stack } from '../layout/stack';

/** What the app still owes: a theme names a font and does not carry it. */
export function FontSetup({ fonts }: { readonly fonts: Fonts }) {
  const names = [fonts.text, fonts.heading].filter((name) => name?.trim());
  if (names.length === 0) return null;

  const packages = [
    ...new Set(names.map((name) => packageOf(name as string))),
  ].filter((name) => name !== undefined);

  return (
    <Stack>
      <Prose>
        The theme only names the font: your app loads it, and uses it for the
        page with <code>baseline.css</code>.
        {packages.length === 0 &&
          ' This one is not in the list, so the preview shows it only if it is installed on this computer.'}
      </Prose>
      {packages.length > 0 && (
        <pre
          style={{
            margin: 0,
            overflowX: 'auto',
            padding: 'var(--fm-space-inset-m)',
            borderRadius: 'var(--fm-radius-md)',
            background: 'var(--fm-color-muted)',
          }}
        >
          <code>
            {[
              `npm install ${packages.join(' ')}`,
              '',
              ...packages.flatMap((name) =>
                WEIGHTS.map((weight) => `import '${name}/${weight}.css';`),
              ),
              `import '@fmmenchi/tokens/styles/baseline.css';`,
            ].join('\n')}
          </code>
        </pre>
      )}
    </Stack>
  );
}
