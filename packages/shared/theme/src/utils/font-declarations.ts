import { resolveCssVar } from './parse-css.js';
import type { Declarations } from '../theme.types.js';

/** The families a brand writes with, by name. Either may be left out. */
export interface Fonts {
  /** Everything that is read: body text, labels, buttons. */
  readonly text?: string;
  /** Headings, when they differ from the text. */
  readonly heading?: string;
}

const NAME = /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u;
/** Keywords, which a browser takes for a family's name once they are quoted. */
const GENERIC =
  /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-(serif|sans-serif|monospace|rounded))$/;

/** Whether this is one family's name, and not a list, a url or a stray quote. */
export function isFontName(name: string): boolean {
  return NAME.test(name.trim());
}

function family(name: string): string {
  if (!isFontName(name)) {
    throw new Error(
      `Not a font name: ${JSON.stringify(name)}. Give one family, such as Inter.`,
    );
  }
  const trimmed = name.trim();
  return GENERIC.test(trimmed) ? trimmed : `'${trimmed}'`;
}

/**
 * What a theme states for these fonts, and NOTHING FOR ONE NOBODY CHOSE: an app may have
 * set its own at `:root`, and a theme that restated the installed stack would undo it.
 *
 * A NAME, NOT A FILE. The app loads the font, so the installed stack stays behind it for
 * when it has not. Headings follow the text unless they are given their own, and that is
 * restated too: a custom property settles where it is declared.
 */
export function fontDeclarations(
  installed: Declarations,
  { text, heading }: Fonts,
): Record<string, string> {
  const sans = () =>
    resolveCssVar(installed.get('--fm-font-sans') ?? 'sans-serif', installed);

  return {
    ...(text && {
      '--fm-font-sans': `${family(text)}, ${sans()}`,
      '--fm-font-heading': 'var(--fm-font-sans)',
    }),
    ...(heading && {
      '--fm-font-heading': `${family(heading)}, var(--fm-font-sans)`,
    }),
  };
}
