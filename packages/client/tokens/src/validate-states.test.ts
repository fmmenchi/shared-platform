import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { parseTheme, toTheme } from '@fmmenchi/theme';
import { validateRoles } from '@fmmenchi/theme';
import { validateStates } from '@fmmenchi/theme';

/**
 * Which way the states move is the fill's to choose (ADR-0033 §7), but both have to
 * move the same way. The shipped themes both darken, so the other way is made here.
 */

const styles = join(dirname(fileURLToPath(import.meta.url)), 'styles');
const read = (p: string) => readFileSync(join(styles, p), 'utf8');

const light = toTheme(parseTheme(read('vars.css')));
const dark = toTheme(parseTheme(read('vars.css'), read('presets/dark.css')));

describe('validateStates', () => {
  it('catches hover and active moving opposite ways', () => {
    const apart = { ...dark, 'primary-hover': 'oklch(70% 0.13 256)' };

    const messages = validateStates(validateRoles(apart).parsable).map(
      (v) => v.message,
    );
    expect(messages.join('\n')).toMatch(
      /"primary-active" moves away from "primary" the other way/,
    );
  });

  it('accepts either direction when both states share it', () => {
    const lightens = {
      ...dark,
      'primary-hover': 'oklch(70% 0.13 256)',
      'primary-active': 'oklch(75% 0.13 256)',
    };
    expect(validateStates(validateRoles(lightens).parsable)).toEqual([]);
    expect(validateStates(validateRoles(dark).parsable)).toEqual([]);
    expect(validateStates(validateRoles(light).parsable)).toEqual([]);
  });
});
