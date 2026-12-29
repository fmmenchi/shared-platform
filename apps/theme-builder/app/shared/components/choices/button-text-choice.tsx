import { BUTTON_TEXTS, type ButtonText } from '@fmmenchi/theme';
import { Fieldset } from '@fmmenchi/ui/fieldset';
import { FieldsetContent } from '@fmmenchi/ui/fieldset-content';
import { FieldsetLegend } from '@fmmenchi/ui/fieldset-legend';
import { SegmentedControl } from '@fmmenchi/ui/segmented-control';
import { SegmentedControlItem } from '@fmmenchi/ui/segmented-control-item';

import { useButtonText } from '../../state/button-text-store';
import { Prose } from '../layout/prose';

const LABELS: Record<ButtonText, string> = {
  wcag: 'Accessible',
  apca: 'Prefer white',
};

const MEANING: Record<ButtonText, string> = {
  wcag: 'White or dark, whichever meets WCAG AA. A coral gets dark text.',
  apca: 'White on most colours, as Radix does. It can be below WCAG AA, and an accessibility checker will report it.',
};

/** What decides the text on buttons. It never changes the colour somebody picked. */
export function ButtonTextChoice() {
  const { buttonText, setButtonText } = useButtonText();

  return (
    <Fieldset>
      <FieldsetLegend>Text on buttons</FieldsetLegend>
      <FieldsetContent>
        <SegmentedControl
          name="button-text"
          value={buttonText}
          onValueChange={(value) => setButtonText(value as ButtonText)}
          style={{ justifySelf: 'start' }}
        >
          {BUTTON_TEXTS.map((rule) => (
            <SegmentedControlItem key={rule} value={rule}>
              {LABELS[rule]}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <Prose>{MEANING[buttonText]}</Prose>
      </FieldsetContent>
    </Fieldset>
  );
}
