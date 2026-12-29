import { formatFiles, type Tree } from '@nx/devkit';
import { readInstalledTokens } from '../../lib/judge';
import { readReference, type InstalledReference } from '../../lib/reference';
import { themeFromFile } from './from-file';
import { askTheWizard } from './from-wizard';
import { askForPrimary, pickedFrom } from './pick-colours';
import type { ThemeGeneratorSchema } from './schema';
import { simpleThemes } from './simple';
import { writeThemes, type ThemeToWrite } from './write-theme';

function assertOptions(options: ThemeGeneratorSchema): void {
  if (!/^[a-z][a-z0-9-]*$/.test(options.name)) {
    throw new Error(
      `Invalid theme name "${options.name}" — use a lowercase data-theme value (a-z, 0-9, -).`,
    );
  }
  const choices = Object.keys(pickedFrom(options));
  for (const choice of [
    'radius',
    'buttonText',
    'font',
    'headingFont',
  ] as const) {
    if (options[choice]) choices.push(choice);
  }
  if (options.from && choices.length > 0) {
    throw new Error(
      `--from already states the whole theme, so it cannot be combined with --${choices.join(', --')}.`,
    );
  }
  if (options.gui && (options.from || choices.length > 0)) {
    throw new Error(
      `--gui asks for everything itself, so it cannot be combined with --${options.from ? 'from' : choices.join(', --')}.`,
    );
  }
}

async function themesFromColours(
  options: ThemeGeneratorSchema,
  installed: InstalledReference,
): Promise<ThemeToWrite[]> {
  const flags = pickedFrom(options);
  const picked = Object.keys(flags).length > 0 ? flags : await askForPrimary();
  return simpleThemes(options, picked, installed);
}

/**
 * Write a brand theme into a project, and the `validate-themes` target that gates it.
 *
 * THREE WAYS TO SAY WHAT YOU WANT, ONE WAY TO WRITE IT (ADR-0033): a few colours
 * completed from the installed reference, the wizard, or a file it exported. All end as
 * complete declarations in `writeThemes`.
 */
export async function themeGenerator(
  tree: Tree,
  options: ThemeGeneratorSchema,
) {
  assertOptions(options);

  if (options.from) {
    const { version } = readInstalledTokens(tree.root, options.tokensPath);
    const theme = themeFromFile({ ...options, from: options.from }, version);
    await writeThemes(tree, options, [theme], version);
  } else {
    const installed = readReference(tree.root, options.tokensPath);
    const themes = options.gui
      ? await askTheWizard(options, installed)
      : await themesFromColours(options, installed);
    await writeThemes(tree, options, themes, installed.tokensVersion);
  }

  await formatFiles(tree);
}

export default themeGenerator;
