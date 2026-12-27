import type { ColorRole } from '@fmmenchi/theme';

import { PairRow } from './pair-row';
import type { RoleVerdict } from '../logic/use-role-verdict';
import { CELL } from './cell';

/** The declared pairings of one group, each shown as the thing it describes. */
export function PairsTable({
  pairs,
  verdict,
}: {
  readonly pairs: ReadonlyArray<readonly [ColorRole, ColorRole, number]>;
  readonly verdict: RoleVerdict;
}) {
  return (
    <table style={{ borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th scope="col" style={CELL}>
            Pairing
          </th>
          <th scope="col" style={CELL}>
            As it reads
          </th>
          <th scope="col" style={{ ...CELL, textAlign: 'end' }}>
            Measured
          </th>
          <th scope="col" style={{ ...CELL, textAlign: 'end' }}>
            Floor
          </th>
        </tr>
      </thead>
      <tbody>
        {pairs.map(([background, foreground, floor]) => (
          <PairRow
            key={`${background}-${foreground}`}
            background={background}
            foreground={foreground}
            floor={floor}
            verdict={verdict}
          />
        ))}
      </tbody>
    </table>
  );
}
