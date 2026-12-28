import preview from '../../../.storybook/preview';
import { DeclaredPairs } from './color-specimens.js';
import { Palette } from './palette.js';
import { RoleMatrix } from './matrix.js';
import { PaletteBases, PaletteRamps } from './ramps.js';
import { REMAINING_GROUPS } from './token-data.js';

/**
 * STORIES rather than a bare MDX page, and the reason is the Theme toolbar: the
 * decorator that sets `data-theme` runs per story, so specimens built straight
 * into MDX would render in whatever theme was up when the page mounted and then
 * ignore the toggle.
 *
 * It also buys the check for free — `@storybook/addon-vitest` runs stories as
 * tests, so a specimen that throws fails `nx test` instead of quietly rendering
 * an empty page nobody opens.
 */
const meta = preview.meta({
  title: 'Foundations/Colors',
  parameters: {
    // Swatch grids and a measurement table have nothing to put in a Controls
    // panel, and an empty one reads as a missing one.
    controls: { disable: true },
  },
});

export const Bases = meta.story({ render: () => <PaletteBases /> });

export const Ramps = meta.story({ render: () => <PaletteRamps /> });

export const Matrix = meta.story({ render: () => <RoleMatrix /> });

export const SurfacesInputsNeutrals = meta.story({
  render: () => <Palette groups={REMAINING_GROUPS} />,
});

export const Contrast = meta.story({ render: () => <DeclaredPairs /> });
