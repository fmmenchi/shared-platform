import { describe, expect, it } from 'vitest';

import { ACTION_FAMILIES, COLOR_ROLES } from '../tokens.types.js';
import {
  BUTTON_TEXT_VAR,
  buttonTextOf,
  withButtonText,
} from './button-text.js';
import { emitTheme } from './emit-theme.js';
import {
  CONTRAST_PAIRS,
  isButtonText,
  validateContrast,
} from './validate-contrast.js';
import { validateRoles } from './validate-roles.js';

const declared = new Map([['--fm-color-primary', 'red']]);

describe('the rule for button text', () => {
  it('is WCAG for a theme that says nothing, or says something else', () => {
    expect(buttonTextOf(declared)).toBe('wcag');
    expect(buttonTextOf(new Map([[BUTTON_TEXT_VAR, 'none']]))).toBe('wcag');
  });

  it('is stated by the theme, and taken back without a trace', () => {
    const stated = withButtonText(declared, 'apca');

    expect(buttonTextOf(stated)).toBe('apca');
    expect(withButtonText(declared, 'wcag')).toBe(declared);
    expect([...withButtonText(stated, 'wcag')]).toEqual([...declared]);
  });

  it('covers the actions and their states, and no other pair', () => {
    expect(
      CONTRAST_PAIRS.filter(([bg, fg]) => isButtonText(bg, fg)).map(
        ([bg]) => bg,
      ),
    ).toEqual(
      expect.arrayContaining(
        ACTION_FAMILIES.flatMap((f) => [f, `${f}-hover`, `${f}-active`]),
      ),
    );
    expect(isButtonText('primary-subtle', 'primary-subtle-foreground')).toBe(
      false,
    );
    expect(isButtonText('primary-mark', 'primary-mark-foreground')).toBe(false);
    expect(isButtonText('error', 'error-foreground')).toBe(false);
  });

  const failing = (fill: string, rule: 'wcag' | 'apca') => {
    const colors = {
      ...Object.fromEntries(COLOR_ROLES.map((role) => [role, '#ffffff'])),
      primary: fill,
      success: fill,
    };
    return validateContrast(colors, validateRoles(colors).parsable, rule).map(
      ({ pair }) => pair?.join(),
    );
  };

  it('lets white on a coral through on a button, and nowhere else', () => {
    expect(failing('#ff5a5f', 'wcag')).toContain('primary,primary-foreground');
    expect(failing('#ff5a5f', 'apca')).not.toContain(
      'primary,primary-foreground',
    );
    expect(failing('#ff5a5f', 'apca')).toContain('success,success-foreground');
  });

  it('still refuses white on a yellow', () => {
    expect(failing('#ffd400', 'apca')).toContain('primary,primary-foreground');
  });

  it('is said in the header of the file', () => {
    const file = (roles: [string, string][]) => emitTheme({ name: 'x', roles });

    expect(file([[BUTTON_TEXT_VAR, 'apca']])).toContain('may be below');
    expect(file([])).not.toContain('APCA');
  });
});
