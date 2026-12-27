import { FieldsetContent } from '@fmmenchi/ui/fieldset-content';
import { FormColorPicker } from '@fmmenchi/ui/form-color-picker';

import { FAMILIES } from '../../../../shared/logic/theme/bases';

/** The light seven: form fields, so they can fail on submit and be linked to. */
export function LightColourFields() {
  return (
    <FieldsetContent orientation="horizontal" className="theme-builder-bases">
      {FAMILIES.map((family) => (
        <FormColorPicker key={family} name={family} label={family} />
      ))}
    </FieldsetContent>
  );
}
