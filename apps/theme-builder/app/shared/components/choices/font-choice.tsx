import { isFontName, type Fonts } from '@fmmenchi/theme';
import { Field } from '@fmmenchi/ui/field';
import { Fieldset } from '@fmmenchi/ui/fieldset';
import { FieldsetContent } from '@fmmenchi/ui/fieldset-content';
import { FieldsetLegend } from '@fmmenchi/ui/fieldset-legend';
import { Input } from '@fmmenchi/ui/input';

import { useFonts } from '../../state/fonts-store';
import { Prose } from '../layout/prose';

const FIELDS: ReadonlyArray<{
  readonly font: keyof Fonts;
  readonly label: string;
  readonly placeholder: string;
}> = [
  { font: 'text', label: 'Text font', placeholder: 'The system font' },
  { font: 'heading', label: 'Heading font', placeholder: 'Same as the text' },
];

/** The fonts, by name. Live, and the same question in both modes. */
export function FontChoice() {
  const { fonts, setFonts } = useFonts();

  return (
    <Fieldset>
      <FieldsetLegend>Fonts</FieldsetLegend>
      <Prose>
        Optional. The theme carries only the name, and your app loads the font.
        The preview shows it if it is installed on this computer.
      </Prose>
      <FieldsetContent orientation="horizontal">
        {FIELDS.map(({ font, label, placeholder }) => {
          const name = fonts[font] ?? '';
          return (
            <Field
              key={font}
              label={label}
              error={
                name.trim() && !isFontName(name)
                  ? 'Write one font name, such as Inter.'
                  : undefined
              }
            >
              <Input
                value={name}
                placeholder={placeholder}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) =>
                  setFonts({ ...fonts, [font]: event.currentTarget.value })
                }
              />
            </Field>
          );
        })}
      </FieldsetContent>
    </Fieldset>
  );
}
