import {
  completeTheme,
  fontDeclarations,
  withRadius,
  type Bases,
  type RenderedFill,
} from '@fmmenchi/theme';
import { logger } from '@nx/devkit';
import type { InstalledReference } from '../../lib/reference';
import type { ThemeGeneratorSchema } from './schema';
import { schemesOf } from './schemes';
import type { ThemeToWrite } from './write-theme';

/**
 * Say which colour each pick became. A legal theme may not be able to use the exact one
 * (a light yellow cannot be a fill here), and that is better learnt now than in the app.
 */
function report(scheme: string, fills: readonly RenderedFill[]): void {
  for (const { role, picked, rendered } of fills) {
    logger.info(`  ${scheme.padEnd(5)} ${role}: ${picked} → ${rendered}`);
  }
}

/** A theme names a font and nothing more, so what the app still owes is said here. */
function remindOfFonts(names: readonly string[]): void {
  if (names.length === 0) return;
  logger.info(
    `Your app loads ${names.join(' and ')}: the theme only names it. For text to use it, import ` +
      '@fmmenchi/tokens/styles/baseline.css, or set `font-family: var(--fm-font-sans)` on the body.',
  );
}

/** A few colours, the corners and the fonts → complete themes. */
export function simpleThemes(
  options: ThemeGeneratorSchema,
  picked: Partial<Bases>,
  { reference }: InstalledReference,
): ThemeToWrite[] {
  const radius = options.radius ?? 'medium';
  const fonts = fontDeclarations(reference.light, {
    text: options.font,
    heading: options.headingFont,
  });
  const completed = completeTheme(
    {
      light: withRadius(reference.light, radius),
      dark: withRadius(reference.dark, radius),
    },
    picked,
  );

  remindOfFonts(
    [options.font, options.headingFont].filter((name) => name !== undefined),
  );
  logger.info('Your colours, and the closest the contract allows:');
  return schemesOf(options).map(({ scheme, name }) => {
    report(scheme, completed[scheme].fills);
    return {
      name,
      scheme,
      declarations: { ...completed[scheme].declarations, ...fonts },
      source: `The ${scheme} theme made from these colours`,
    };
  });
}
