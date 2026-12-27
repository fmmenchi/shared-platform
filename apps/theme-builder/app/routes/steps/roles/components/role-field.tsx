import type { ColorRole } from '@fmmenchi/theme';
import type { ReactNode } from 'react';

import { readPointer, writePointer } from '../logic/rung-pointer';
import { RungMenu, type RungOption } from './rung-menu';
import { Swatch } from './swatch';

/** One role: its colour, its name, and the rung it points at. */
export function RoleField({
  role,
  colour,
  declaration,
  options,
  overridden,
  onPoint,
}: {
  readonly role: ColorRole;
  readonly colour: string | undefined;
  readonly declaration: string;
  readonly options: readonly RungOption[];
  readonly overridden: boolean;
  readonly onPoint: (declaration: string) => void;
}) {
  const flat = declaration.replace(/\s+/g, ' ');
  const pointer = readPointer(flat);

  return (
    <label
      style={{
        display: 'grid',
        gridTemplateColumns: 'auto 1fr',
        alignItems: 'center',
        gap: 'var(--fm-space-inline-s)',
      }}
    >
      <Swatch colour={colour} />
      <span style={{ display: 'grid', gap: '0.125rem' }}>
        <Code>{role}</Code>
        {pointer === undefined ? (
          <Code>{flat}</Code>
        ) : (
          <RungMenu
            options={options}
            value={pointer.token}
            overridden={overridden}
            onChange={(token) => onPoint(writePointer({ ...pointer, token }))}
          />
        )}
      </span>
    </label>
  );
}

function Code({ children }: { readonly children: ReactNode }) {
  return <code style={{ fontSize: 'var(--fm-text-xs)' }}>{children}</code>;
}
