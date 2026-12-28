import { describe, expect, it } from 'vitest';

import { RADII, withRadius } from './with-radius.js';

const declared = new Map([
  ['--fm-radius-sm', '0.25rem'],
  ['--fm-radius-md', '6px'],
  ['--fm-color-primary', 'red'],
]);

describe('withRadius', () => {
  it('offers three choices, from sharp to soft', () => {
    expect(RADII).toEqual(['sharp', 'medium', 'soft']);
  });

  it('leaves the stylesheet’s own corners alone at medium', () => {
    expect(withRadius(declared, 'medium')).toBe(declared);
  });

  it('scales what the stylesheet declares, in its own unit, and nothing else', () => {
    expect([...withRadius(declared, 'soft')]).toEqual([
      ['--fm-radius-sm', '0.5rem'],
      ['--fm-radius-md', '12px'],
      ['--fm-color-primary', 'red'],
    ]);
    expect(withRadius(declared, 'sharp').get('--fm-radius-sm')).toBe('0rem');
  });

  it('does not touch the declarations it was handed', () => {
    withRadius(declared, 'sharp');
    expect(declared.get('--fm-radius-sm')).toBe('0.25rem');
  });

  it('names a radius it cannot scale', () => {
    const odd = new Map([['--fm-radius-md', 'calc(1px + 2px)']]);
    expect(() => withRadius(odd, 'soft')).toThrow('--fm-radius-md');
  });
});
