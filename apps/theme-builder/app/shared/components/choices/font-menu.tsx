import { isFontName } from '@fmmenchi/theme';
import { Combobox } from '@fmmenchi/ui/combobox';
import { Field } from '@fmmenchi/ui/field';
import { useState } from 'react';

import { CATALOGUE } from '../../logic/theme/font-catalogue';
import { FontFiles } from '../preview/font-files';

/** Says the field opens a list. The click goes through it to the field, which opens it. */
function MenuArrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      style={{
        position: 'absolute',
        insetInlineEnd: '0.75rem',
        insetBlockStart: 'calc(50% - 8px)',
        pointerEvents: 'none',
      }}
    >
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

/** Pick a font, each written in itself, or type the name of one that is not listed. */
export function FontMenu({
  label,
  none,
  value,
  onChange,
}: {
  readonly label: string;
  /** What the first row says: nobody chose, so this is what you get. */
  readonly none: string;
  readonly value: string;
  readonly onChange: (font: string) => void;
}) {
  const [opened, setOpened] = useState(false);
  // The first row is a row like the others, so it needs words: an empty item is no item
  // to the Combobox, and a pick of it does nothing.
  const rows = [none, ...CATALOGUE];
  const text = value || none;

  return (
    <Field
      label={label}
      error={
        value.trim() && !isFontName(value)
          ? 'Write one font name, such as Inter.'
          : undefined
      }
    >
      {opened && <FontFiles fonts={CATALOGUE} weights={[400]} />}
      <div style={{ position: 'relative' }}>
        <Combobox
          items={rows}
          getKey={(font) => font}
          getLabel={(font) => font}
          renderItem={(font) => (
            <span
              style={font === none ? undefined : { fontFamily: `'${font}'` }}
            >
              {font}
            </span>
          )}
          freeText
          value={rows.find((font) => font === text) ?? null}
          query={value}
          // The TEXT is the answer, picked or typed: a pick writes its label in the box.
          onQueryChange={(next) => onChange(next === none ? '' : next)}
          placeholder={none}
          onOpenChange={(open) => open && setOpened(true)}
          spellCheck={false}
          style={{ paddingInlineEnd: '2.25rem' }}
        />
        <MenuArrow />
      </div>
    </Field>
  );
}
