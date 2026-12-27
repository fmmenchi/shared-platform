import { formatFiles, type Tree } from '@nx/devkit';
import { readInstalledTokens } from '../../lib/judge';
import { readReference } from '../../lib/reference';
import { themeFromFile } from './from-file';
import { askForPrimary, pickedFrom } from './pick-colours';
import type { ThemeGeneratorSchema } from './schema';
import { simpleThemes } from './simple';
import { writeThemes } from './write-theme';

function assertOptions(options: ThemeGeneratorSchema): void {
  if (!/^[a-z][a-z0-9-]*$/.test(options.name)) {
    throw new Error(
      `Invalid theme name "${options.name}" — use a lowercase data-theme value (a-z, 0-9, -).`,
    );
  }
  const colours = Object.keys(pickedFrom(options));
  if (options.from && colours.length > 0) {
    throw new Error(
      `--from already states every colour, so it cannot be combined with --${colours.join(', --')}.`,
    );
  }
}

/**
 * Write a brand theme into a project, and the `validate-themes` target that gates it.
 *
 * SEVERAL WAYS TO SAY WHAT YOU WANT, ONE WAY TO WRITE IT (ADR-0033): a few colours
 * completed from the installed reference, or a file the wizard exported. Both end as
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
    const flags = pickedFrom(options);
    const picked =
      Object.keys(flags).length > 0 ? flags : await askForPrimary();
    await writeThemes(
      tree,
      options,
      simpleThemes(options, picked, installed),
      installed.tokensVersion,
    );
  }

  await formatFiles(tree);
}

export default themeGenerator;
