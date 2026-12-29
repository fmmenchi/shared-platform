import { describe, expect, it } from 'vitest';

import { fontDeclarations, isFontName } from './font-declarations.js';

const installed = new Map([
  ['--fm-font-sans', 'ui-sans-serif, system-ui, sans-serif'],
  ['--fm-font-heading', 'var(--fm-font-sans)'],
]);

describe('fontDeclarations', () => {
  it('says nothing when nobody chose a font', () => {
    expect(fontDeclarations(installed, {})).toEqual({});
    expect(fontDeclarations(installed, { text: '', heading: '' })).toEqual({});
  });

  it('keeps the installed stack behind the name, and headings on the text', () => {
    expect(fontDeclarations(installed, { text: ' Inter ' })).toEqual({
      '--fm-font-sans': "'Inter', ui-sans-serif, system-ui, sans-serif",
      '--fm-font-heading': 'var(--fm-font-sans)',
    });
  });

  it('gives headings their own, with or without a text font', () => {
    const heading = "'Playfair Display', var(--fm-font-sans)";
    expect(
      fontDeclarations(installed, { heading: 'Playfair Display' }),
    ).toEqual({ '--fm-font-heading': heading });
    expect(
      fontDeclarations(installed, {
        text: 'Inter',
        heading: 'Playfair Display',
      })['--fm-font-heading'],
    ).toBe(heading);
  });

  it('does not quote a generic family, which would make it a name', () => {
    expect(
      fontDeclarations(installed, { heading: 'serif' })['--fm-font-heading'],
    ).toBe('serif, var(--fm-font-sans)');
  });

  it.each(['Inter, Arial', "Inter'", 'Inter; }', 'url(x)', '-', '"Inter"'])(
    'refuses %s, which is not one name',
    (text) => {
      expect(isFontName(text)).toBe(false);
      expect(() => fontDeclarations(installed, { text })).toThrow(
        'Not a font name',
      );
    },
  );

  it.each(['Inter', 'Source Sans 3', 'M PLUS 1p', 'Söhne', 'IBM Plex Sans'])(
    'takes %s',
    (name) => expect(isFontName(name)).toBe(true),
  );
});
