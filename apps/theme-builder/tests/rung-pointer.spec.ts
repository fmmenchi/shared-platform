import { COLOR_ROLES, colorVar } from '@fmmenchi/theme';
import { describe, expect, it } from 'vitest';

import {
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
});
