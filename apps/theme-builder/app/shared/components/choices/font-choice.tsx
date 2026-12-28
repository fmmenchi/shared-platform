import { Fieldset } from '@fmmenchi/ui/fieldset';
import { FieldsetContent } from '@fmmenchi/ui/fieldset-content';
import { FieldsetLegend } from '@fmmenchi/ui/fieldset-legend';

import { useFonts } from '../../state/fonts-store';
import { FontMenu } from './font-menu';
import { FontSetup } from './font-setup';

/** The fonts, by name. Live, and the same question in both modes. */
export function FontChoice() {
  const { fonts, setFonts } = useFonts();

  return (
    <Fieldset>
      <FieldsetLegend>Fonts</FieldsetLegend>
      <FieldsetContent orientation="horizontal">
        <FontMenu
          label="Text font"
          none="System font"
          value={fonts.text ?? ''}
          onChange={(text) => setFonts({ ...fonts, text })}
        />
        <FontMenu
          label="Heading font"
          none="Same as the text"
          value={fonts.heading ?? ''}
          onChange={(heading) => setFonts({ ...fonts, heading })}
        />
      </FieldsetContent>
      <FontSetup fonts={fonts} />
    </Fieldset>
  );
}
