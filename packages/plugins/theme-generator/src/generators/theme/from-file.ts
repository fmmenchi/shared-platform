import { logger } from '@nx/devkit';
import type { ThemeGeneratorSchema } from './schema';
import { readThemeFile, versionNotice } from './theme-file';
import type { ThemeToWrite } from './write-theme';

/** A theme file → the theme it describes. One file is one scheme. */
export function themeFromFile(
  options: ThemeGeneratorSchema & { from: string },
  tokensVersion: string,
): ThemeToWrite {
  const file = readThemeFile(options.from);

  // SAID, NOT REFUSED: tokens releases far more often than its roles change, and
  // whether the theme still fits is what the validation right after this answers.
  const notice = versionNotice(file, tokensVersion);
  if (notice) logger.warn(notice);

  return {
    name: options.name,
    scheme: options.scheme ?? 'light',
    declarations: file.declarations,
    source: notice ? `${file.path} (${notice})` : file.path,
  };
}
