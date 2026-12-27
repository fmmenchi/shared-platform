import {
  joinPathFragments,
  readProjectConfiguration,
  type Tree,
} from '@nx/devkit';
import { emitTheme } from '@fmmenchi/theme';
import { judgeTheme } from '../../lib/judge';
import { validationGenerator } from '../validation/validation';
import type { ThemeGeneratorSchema } from './schema';
import type { Scheme } from './schemes';
import type { Declarations } from './theme-file';

export interface ThemeToWrite {
  readonly name: string;
  readonly scheme: Scheme;
  readonly declarations: Declarations;
  /** Where it came from, for the message when it is refused. */
  readonly source: string;
}

/**
 * Refuse a theme the pipeline would refuse, before it reaches the repo.
 *
 * Judged on the declarations ALONE: a theme written here carries its own bases, rungs
 * and roles, so a reference it cannot satisfy is a hole in it.
 */
export function assertAllowed(themes: readonly ThemeToWrite[]): void {
  for (const { source, declarations } of themes) {
    const { ok, problems } = judgeTheme(new Map(Object.entries(declarations)));
    if (!ok) {
      throw new Error(
        `${source} is not a valid theme, so nothing was written:\n  ` +
          problems.join('\n  '),
      );
    }
  }
}

/**
 * THE ONE WAY A THEME REACHES A WORKSPACE (ADR-0033 §1), whichever way it was asked for.
 *
 * Every theme is judged before the first is written, so a pair is written whole or not
 * at all. `--skipValidation` means "do not gate this theme": neither the check nor the
 * target.
 */
export async function writeThemes(
  tree: Tree,
  options: ThemeGeneratorSchema,
  themes: readonly ThemeToWrite[],
  tokensVersion: string,
): Promise<void> {
  if (!options.skipValidation) assertAllowed(themes);

  const { root } = readProjectConfiguration(tree, options.project);
  const written = themes.map(({ name, scheme, declarations }) => {
    const path = joinPathFragments(
      root,
      options.directory ?? 'src/themes',
      `${name}.css`,
    );
    tree.write(
      path,
      emitTheme({
        name,
        roles: Object.entries(declarations),
        scheme,
        generatedBy: '@fmmenchi/nx-theme-generator:theme',
        tokensVersion,
        validateWith: `nx run ${options.project}:validate-themes`,
      }),
    );
    return path;
  });

  if (!options.skipValidation) {
    await validationGenerator(tree, {
      project: options.project,
      themes: written,
    });
  }
}
