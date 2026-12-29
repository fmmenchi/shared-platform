import {
  BUTTON_TEXT_FLOOR,
  isButtonText,
  lightnessContrast,
  type ColorRole,
} from '@fmmenchi/theme';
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
  verdict: { theme, failing, buttonText },
}: {
  readonly background: ColorRole;
  readonly foreground: ColorRole;
  readonly floor: number;
  readonly verdict: RoleVerdict;
}) {
  const fill = theme[background];
  const ink = theme[foreground];
  // Shown in the measure it is judged by: a 3.1:1 ticked beside a 4.5:1 floor is a lie.
  const apca = buttonText === 'apca' && isButtonText(background, foreground);
  const measured = () => {
    if (!fill || !ink) return '—';
    if (!apca) return `${wcagContrast(fill, ink).toFixed(2)}:1`;
    const lc = lightnessContrast(ink, fill);
    return lc === undefined ? '—' : `Lc ${lc.toFixed(0)}`;
  };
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
        {measured()}
        {failed ? ' ✗' : ' ✓'}
      </td>
      <td style={{ ...NUMBER_CELL, color: 'var(--fm-color-muted-foreground)' }}>
        {apca ? `Lc ${BUTTON_TEXT_FLOOR}` : `${floor.toFixed(1)}:1`}
      </td>
    </tr>
  );
}
