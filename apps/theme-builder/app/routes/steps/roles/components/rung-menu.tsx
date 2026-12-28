import { Combobox } from '@fmmenchi/ui/combobox';

import { Swatch } from './swatch';

export interface RungOption {
  readonly token: string;
  readonly label: string;
  readonly colour: string | undefined;
}

/**
 * Every rung a role could point at, each shown and not just named.
 *
 * FLAT, because `Combobox` takes one list and draws no group headers. The order is what
 * carries the grouping (`orderRungOptions`), and every label already names its family.
 */
export function RungMenu({
  options,
  value,
  overridden,
  onChange,
}: {
  readonly options: readonly RungOption[];
  readonly value: string;
  readonly overridden: boolean;
  readonly onChange: (token: string) => void;
}) {
  return (
    <Combobox
      items={options}
      getKey={(option) => option.token}
      getLabel={(option) => option.label}
      renderItem={(option) => (
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--fm-space-inline-s)',
          }}
        >
          <Swatch colour={option.colour} />
          {option.label}
        </span>
      )}
      value={value}
      onValueChange={(next) => {
        // `null` is the cleared state, and a role always points somewhere: writing
        // `var()` would be a declaration that resolves to nothing.
        if (next !== null) onChange(next);
      }}
      style={
        overridden ? { borderColor: 'var(--fm-color-primary-mark)' } : undefined
      }
    />
  );
}
