import { RADII, type Radius } from '@fmmenchi/theme';
import { Fieldset } from '@fmmenchi/ui/fieldset';
import { FieldsetContent } from '@fmmenchi/ui/fieldset-content';
import { FieldsetLegend } from '@fmmenchi/ui/fieldset-legend';
import { SegmentedControl } from '@fmmenchi/ui/segmented-control';
import { SegmentedControlItem } from '@fmmenchi/ui/segmented-control-item';

import { useRadius } from '../../state/radius-store';

const LABELS: Record<Radius, string> = {
  sharp: 'Sharp',
  medium: 'Medium',
  soft: 'Soft',
};

/** How round the corners are. Live, and the same question in both modes. */
export function RadiusChoice() {
  const { radius, setRadius } = useRadius();

  return (
    <Fieldset>
      <FieldsetLegend>Corners</FieldsetLegend>
      <FieldsetContent>
        <SegmentedControl
          name="radius"
          value={radius}
          onValueChange={(value) => setRadius(value as Radius)}
          style={{ justifySelf: 'start' }}
        >
          {RADII.map((choice) => (
            <SegmentedControlItem key={choice} value={choice}>
              {LABELS[choice]}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </FieldsetContent>
    </Fieldset>
  );
}
