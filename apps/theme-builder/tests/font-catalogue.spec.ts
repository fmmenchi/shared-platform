import { isFontName } from '@fmmenchi/theme';
import { describe, expect, it } from 'vitest';

import {
  CATALOGUE,
  packageOf,
  stylesheetOf,
} from '../app/shared/logic/theme/font-catalogue';

describe('the fonts the menu offers', () => {
  it('are all names a theme may carry', () => {
    expect(CATALOGUE.filter((name) => !isFontName(name))).toEqual([]);
  });

  it('come from the package npm has for them, however they were typed', () => {
    expect(packageOf('Source Sans 3')).toBe('@fontsource/source-sans-3');
    expect(packageOf(' inter ')).toBe('@fontsource/inter');
    expect(stylesheetOf('Inter', 600)).toBe(
      'https://cdn.jsdelivr.net/npm/@fontsource/inter@6/600.css',
    );
  });

  it('do not invent a package for a font nobody listed', () => {
    expect(packageOf('Acme Grotesk')).toBeUndefined();
    expect(stylesheetOf('Acme Grotesk', 400)).toBeUndefined();
  });
});
