import { parseTheme, type ThemeReference } from '@fmmenchi/theme';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { readInstalledTokens } from './judge';

export interface InstalledReference {
  readonly reference: ThemeReference;
  readonly tokensVersion: string;
}

/**
 * The reference theme the person has INSTALLED, both schemes: every default comes from
 * here, which is what makes the result compatible with their tokens and not with ours.
 *
 * Dark is read OVER `vars.css`, the way a browser reads it: alone it points at greys
 * only `vars.css` declares.
 */
export function readReference(
  root: string,
  tokensPath?: string,
): InstalledReference {
  const { path, version } = readInstalledTokens(root, tokensPath);
  if (path === undefined) {
    throw new Error(
      'Could not resolve @fmmenchi/tokens from the workspace root. ' +
        'Install it, or pass --tokensPath=<path to its vars.css>.',
    );
  }

  const darkPath = join(dirname(path), 'presets/dark.css');
  if (!existsSync(darkPath)) {
    throw new Error(
      `No dark preset beside ${path}: expected ${darkPath}. The theme starts from both.`,
    );
  }

  const vars = readFileSync(path, 'utf8');
  return {
    reference: {
      light: parseTheme(vars),
      dark: parseTheme(vars, readFileSync(darkPath, 'utf8')),
    },
    tokensVersion: version,
  };
}
