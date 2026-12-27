import { ColorPicker } from '@fmmenchi/ui/color-picker';
import { Field } from '@fmmenchi/ui/field';
import { Fieldset } from '@fmmenchi/ui/fieldset';
import { FieldsetContent } from '@fmmenchi/ui/fieldset-content';
import { FieldsetLegend } from '@fmmenchi/ui/fieldset-legend';

import { useBases } from '../../../shared/state/bases-store';
import { SIMPLE_FAMILIES } from '../logic/simple-families';

/** One colour is enough. Live, like every colour in the wizard. */
export function ColourChoices() {
  const { bases, setBases } = useBases();

  return (
    <Fieldset>
      <FieldsetLegend>Your colours</FieldsetLegend>
      <FieldsetContent orientation="horizontal" className="theme-builder-bases">
        {SIMPLE_FAMILIES.map((family) => (
          <Field key={family} label={family}>
            <ColorPicker
              value={bases[family]}
              onChange={(event) =>
                setBases({ ...bases, [family]: event.currentTarget.value })
              }
            />
          </Field>
        ))}
      </FieldsetContent>
    </Fieldset>
  );
}
