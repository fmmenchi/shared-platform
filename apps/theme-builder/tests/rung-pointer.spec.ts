import { COLOR_ROLES, colorVar } from '@fmmenchi/theme';
import { describe, expect, it } from 'vitest';

import {
  drawnFromBase,
  readPointer,
  writePointer,
  type RungPointer,
} from '../app/routes/steps/roles/logic/rung-pointer';
import { DARK_DECLARED, DECLARED } from './reference';

describe('a role’s pointer', () => {
  it('reads and writes back every role both stylesheets declare', () => {
    // A role whose spelling it did not know would lose its menu, silently.
    for (const declared of [DECLARED, DARK_DECLARED]) {
      for (const role of COLOR_ROLES) {
        const flat = (declared.get(colorVar(role)) as string)
          .replace(/\s+/g, ' ')
          .trim();
        // A dark action is drawn from its base, and the menu names that instead.
        if (drawnFromBase(flat)) continue;
        const pointer = readPointer(flat);

        expect(pointer, `${role}: ${flat}`).toBeDefined();
        expect(readPointer(writePointer(pointer as RungPointer))).toEqual(
          pointer,
        );
      }
    }
  });

  it('leaves a colour stated outright alone', () => {
    expect(readPointer('#ff0000')).toBeUndefined();
  });

  it('names a colour drawn from a base, which no rung is', () => {
    expect(drawnFromBase('var(--fm-palette-primary-base)')).toBe(
      'your primary',
    );
    expect(
      drawnFromBase(
        'oklch(from var(--fm-palette-accent-base) calc(l + 0.03) c h)',
      ),
    ).toBe('from your accent');
    expect(drawnFromBase('var(--fm-palette-primary-700)')).toBeUndefined();
    expect(drawnFromBase('#ff0000')).toBeUndefined();
  });
});
