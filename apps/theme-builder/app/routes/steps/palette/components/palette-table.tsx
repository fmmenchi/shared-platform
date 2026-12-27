import { generatePalette, type Bases, type Ramp } from '@fmmenchi/theme';
import { useMemo } from 'react';

import { FAMILIES } from '../../../../shared/logic/theme/bases';
import { shapeOf } from '../../../../shared/logic/theme/ramp-shape';
import { PaletteSwatch } from './palette-swatch';

/** Seven families across, every rung of one theme's ramp down to its darkest. */
export function PaletteTable({
  bases,
  ramp,
  shipped,
}: {
  readonly bases: Bases;
  readonly ramp: Ramp;
  /** The dark end the stylesheet states, to compare with. */
  readonly shipped: number;
}) {
  const palette = useMemo(() => generatePalette(bases, ramp), [bases, ramp]);

  return (
    <table
      style={{
        borderCollapse: 'separate',
        borderSpacing: 'var(--fm-space-internal-xs)',
      }}
    >
      <caption
        style={{
          captionSide: 'bottom',
          color: 'var(--fm-color-muted-foreground)',
          textAlign: 'start',
          paddingTop: 'var(--fm-space-stack-s)',
        }}
      >
        Seven families, {ramp.length} rungs each, lightness{' '}
        {ramp[0]?.lightness.toFixed(3)} down to{' '}
        {shapeOf(ramp).darkEnd.toFixed(2)}. The design system ships{' '}
        {shipped.toFixed(2)}.
      </caption>
      <thead>
        <tr>
          <th scope="col" style={{ textAlign: 'start' }}>
            Family
          </th>
          {ramp.map(({ step }) => (
            <th key={step} scope="col" style={{ textAlign: 'start' }}>
              {step}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {FAMILIES.map((family) => (
          <tr key={family}>
            <th
              scope="row"
              style={{ textAlign: 'start', fontWeight: 'inherit' }}
            >
              {family}
            </th>
            {ramp.map(({ step }) => (
              <td key={step}>
                <PaletteSwatch
                  name={`${family}-${step}`}
                  colour={palette[family][step] as string}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
