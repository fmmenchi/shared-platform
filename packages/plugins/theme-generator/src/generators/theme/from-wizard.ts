import { logger } from '@nx/devkit';
import { appFiles } from '../../lib/gui/app-files';
import { openBrowser } from '../../lib/gui/open-browser';
import { serveWizard } from '../../lib/gui/serve-wizard';
import type { InstalledReference } from '../../lib/reference';
import type { ThemeGeneratorSchema } from './schema';
import { schemesOf } from './schemes';
import { parseThemeFile } from './theme-file';
import { assertAllowed, type ThemeToWrite } from './write-theme';

/** What the wizard hands back: `{ light, dark }`, each a theme file. */
export function themesFromWizard(
  options: ThemeGeneratorSchema,
  answer: unknown,
): ThemeToWrite[] {
  const pair = (answer ?? {}) as Record<string, unknown>;
  const themes = schemesOf(options).map(({ scheme, name }) => {
    const source = `The ${scheme} theme from the wizard`;
    const { declarations } = parseThemeFile(source, pair[scheme]);
    return { name, scheme, declarations, source };
  });

  // Judged HERE as well as on writing, while the wizard is still open to fix it.
  if (!options.skipValidation) assertAllowed(themes);
  return themes;
}

/**
 * Open the wizard on the person's own tokens and wait for a theme (ADR-0033 §4).
 *
 * It returns themes and writes none: `writeThemes` stays the one way in, so
 * `--dry-run` means the same here as everywhere.
 */
export async function askTheWizard(
  options: ThemeGeneratorSchema,
  { reference, tokensVersion }: InstalledReference,
): Promise<ThemeToWrite[]> {
  if (!process.stdout.isTTY || process.env['CI']) {
    throw new Error(
      '--gui opens a browser and waits for somebody, so it needs a terminal. ' +
        'In a pipeline pass --from=<file>, a theme the wizard exported.',
    );
  }

  const wizard = await serveWizard({
    files: appFiles(),
    declarations: {
      light: [...reference.light],
      dark: [...reference.dark],
      tokensVersion,
    },
    accept: (answer) => themesFromWizard(options, answer),
  });

  logger.info(`The theme wizard is open at ${wizard.url}`);
  logger.info('Waiting for your theme. Ctrl+C to stop without writing.');
  openBrowser(wizard.url);

  return wizard.answer;
}
