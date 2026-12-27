import { completeTheme, type Bases, type RenderedFill } from '@fmmenchi/theme';
import { logger } from '@nx/devkit';
import type { InstalledReference } from '../../lib/reference';
import type { ThemeGeneratorSchema } from './schema';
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

/**
 * A few colours → complete themes. Light and dark together, because somebody who picks
 * one colour expects a whole theme; `--scheme` narrows it to one, under the plain name.
 */
export function simpleThemes(
  options: ThemeGeneratorSchema,
  picked: Partial<Bases>,
  { reference }: InstalledReference,
): ThemeToWrite[] {
  const completed = completeTheme(reference, picked);
  const schemes = options.scheme
    ? [options.scheme]
    : (['light', 'dark'] as const);

  logger.info('Your colours, and the closest the contract allows:');
  return schemes.map((scheme) => {
    report(scheme, completed[scheme].fills);
    const name =
      scheme === 'dark' && !options.scheme
        ? `${options.name}-dark`
        : options.name;
    return {
      name,
      scheme,
      declarations: completed[scheme].declarations,
      source: `The ${scheme} theme made from these colours`,
    };
  });
}
