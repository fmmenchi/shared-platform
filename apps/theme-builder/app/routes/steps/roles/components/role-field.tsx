import type { ColorRole } from '@fmmenchi/theme';
import type { ReactNode } from 'react';

import {
  drawnFromBase,
  readPointer,
  writePointer,
} from '../logic/rung-pointer';
import { RungMenu, type RungOption } from './rung-menu';
import { Swatch } from './swatch';

/**
 * One role: its colour, its name, and the rung it points at.
 *
 * A fill may start on the picked colour instead of a rung (ADR-0033 §7). That start is
 * then the menu's first option, so it can be left and come back to.
 */
export function RoleField({
  role,
  colour,
  declaration,
  start,
  options,
  overridden,
  onPoint,
}: {
  readonly role: ColorRole;
  readonly colour: string | undefined;
  readonly declaration: string;
  /** What the role is before anybody re-points it, and its colour. */
  readonly start: { readonly declaration: string; readonly colour?: string };
  readonly options: readonly RungOption[];
  readonly overridden: boolean;
  readonly onPoint: (declaration: string | undefined) => void;
}) {
  const flat = declaration.replace(/\s+/g, ' ');
  const pointer = readPointer(flat);
  const drawn = drawnFromBase(start.declaration);
  const value = pointer?.token ?? (drawn ? start.declaration : undefined);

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
        {value === undefined ? (
          <Code>{flat}</Code>
        ) : (
          <RungMenu
            options={
              drawn
                ? [
                    {
                      token: start.declaration,
                      label: drawn,
                      colour: start.colour,
                    },
                    ...options,
                  ]
                : options
            }
            value={value}
            overridden={overridden}
            onChange={(token) =>
              onPoint(
                token === start.declaration
                  ? undefined
                  : writePointer({ ...pointer, token }),
              )
            }
          />
        )}
      </span>
    </label>
  );
}

function Code({ children }: { readonly children: ReactNode }) {
  return <code style={{ fontSize: 'var(--fm-text-xs)' }}>{children}</code>;
}
