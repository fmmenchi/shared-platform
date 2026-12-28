import { describe, expect, it } from 'vitest';

/**
 * A STATE IS PAINTED WITH THE MARK (ADR-0033 §7). A fill may be any colour a brand
 * picks, yellow included, so a component that shows selected, on or current with one is
 * invisible under that brand, and looks right in ours.
 *
 * Read from the stylesheets, because our own theme points both at the same rung: no
 * computed style can tell them apart.
 */
const sheets = import.meta.glob<string>('../components/**/*.module.css', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** They carry their own label, which is what a fill is for. */
const ACTIONS = ['badge', 'button', 'tag'];

/** Pointer feedback, over text that stays legible: not a state anybody has to find. */
const HOVER = /hover:(bg|text)-accent(-foreground)?\b/g;

const FILL =
  /\b(?:bg|text|border|outline|fill|stroke)-(?:primary|secondary|accent)(?:-foreground|-hover|-active)?(?![\w-])|--fm-color-(?:primary|secondary|accent)(?:-foreground|-hover|-active)?(?![\w-])/g;

describe('the brand fills', () => {
  it('are used by actions only; a state uses the mark', () => {
    expect(Object.keys(sheets).length).toBeGreaterThan(50);

    const strays = Object.entries(sheets).flatMap(([path, css]) => {
      const name = path.split('/').at(-1)?.replace('.module.css', '') ?? path;
      if (ACTIONS.includes(name)) return [];
      const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(HOVER, '');
      return [...rules.matchAll(FILL)].map(([use]) => `${name}: ${use}`);
    });

    expect(strays).toEqual([]);
  });
});
