import { Heading } from '@fmmenchi/ui/heading';

import { Note } from '../../../shared/components/layout/prose';
import { Stack } from '../../../shared/components/layout/stack';
import { useRenderedColours } from '../logic/use-rendered-colours';
import { ColourChip } from './colour-chip';

const CELL = {
  padding: 'var(--fm-space-inset-s)',
  textAlign: 'start',
} as const;

/** What was picked beside what it became. Nothing until a colour is changed. */
export function RenderedColours() {
  const colours = useRenderedColours();
  if (colours.length === 0) return null;

  return (
    <Stack gap="s">
      <Heading level={2} size="h3" id="rendered-colours">
        What you get
      </Heading>
      <Note>
        On buttons: your colour, or the closest one that keeps the text on it
        readable and, in dark, the button in sight. Checkboxes, tabs and the
        current page may use a darker one in light and a lighter one in dark, so
        they show on the page.
      </Note>
      <div style={{ overflowX: 'auto' }}>
        <table
          aria-labelledby="rendered-colours"
          style={{ borderCollapse: 'collapse' }}
        >
          <thead>
            <tr>
              {['Colour', 'You picked', 'Light theme', 'Dark theme'].map(
                (heading) => (
                  <th key={heading} scope="col" style={CELL}>
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {colours.map(({ family, picked, light, dark }) => (
              <tr key={family}>
                <th scope="row" style={CELL}>
                  {family}
                </th>
                {[picked, light, dark].map((colour, column) => (
                  <td key={column} style={CELL}>
                    <ColourChip colour={colour} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Stack>
  );
}
