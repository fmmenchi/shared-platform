import type { ColorRole } from '@fmmenchi/theme';
import { VisuallyHidden } from '@fmmenchi/ui/visually-hidden';
import { wcagContrast } from 'culori';

import { CELL, NUMBER_CELL } from './cell';
import { PairSample } from './pair-sample';
import type { RoleVerdict } from '../logic/use-role-verdict';

/** One pairing: a sample, what it measures, and the floor it has to clear. */
export function PairRow({
  background,
  foreground,
  floor,
  verdict: { theme, failing },
}: {
  readonly background: ColorRole;
  readonly foreground: ColorRole;
  readonly floor: number;
  readonly verdict: RoleVerdict;
}) {
  const fill = theme[background];
  const ink = theme[foreground];
  const ratio = fill && ink ? wcagContrast(fill, ink) : undefined;
  // The gate's verdict, not a second opinion: `-disabled` pairs are exempt
  // (WCAG 1.4.3) and never appear in `violations`, so a row can be under its
  // floor and still be allowed — which is why the badge follows the gate.
  const failed = failing.has(`${background} × ${foreground}`);

  return (
    <tr>
      <th scope="row" style={{ ...CELL, fontWeight: 'inherit' }}>
        <code>{background}</code>
        <span aria-hidden="true"> × </span>
        <VisuallyHidden> under </VisuallyHidden>
        <code>{foreground}</code>
      </th>
      <td style={CELL}>
        <PairSample fill={fill} ink={ink} />
      </td>
      <td
        style={{
          ...NUMBER_CELL,
          color: failed ? 'var(--fm-color-error)' : undefined,
          fontWeight: failed ? 'var(--fm-font-weight-bold)' : undefined,
        }}
      >
        {ratio === undefined ? '—' : `${ratio.toFixed(2)}:1`}
        {failed ? ' ✗' : ' ✓'}
      </td>
      <td style={{ ...NUMBER_CELL, color: 'var(--fm-color-muted-foreground)' }}>
        {floor.toFixed(1)}:1
      </td>
    </tr>
  );
}
