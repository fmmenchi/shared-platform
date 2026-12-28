import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { parseTheme, toTheme } from '@fmmenchi/theme';
import { validateRoles } from '@fmmenchi/theme';
import { validateStates } from '@fmmenchi/theme';

/**
 * Which way the states move is the fill's to choose (ADR-0033 §7), but both have to
 * move the same way. Asked of both schemes, because the shipped ones go opposite ways.
 */

const styles = join(dirname(fileURLToPath(import.meta.url)), 'styles');
const read = (p: string) => readFileSync(join(styles, p), 'utf8');

const light = toTheme(parseTheme(read('vars.css')));
const dark = toTheme(parseTheme(read('vars.css'), read('presets/dark.css')));

describe('validateStates', () => {
  it('catches hover and active moving opposite ways', () => {
    const darker = { ...dark, 'primary-hover': 'oklch(30% 0.13 256)' };

    const messages = validateStates(validateRoles(darker).parsable).map(
      (v) => v.message,
    );
    expect(messages.join('\n')).toMatch(
      /"primary-active" moves away from "primary" the other way/,
    );
  });

  it('accepts either direction when both states share it', () => {
    // The shipped dark preset lightens, and is allowed; the light one darkens.
    expect(validateStates(validateRoles(dark).parsable)).toEqual([]);
    expect(validateStates(validateRoles(light).parsable)).toEqual([]);
  });
});
