import { readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

export type Declarations = Record<string, string>;

export interface ThemeFile {
  readonly path: string;
  readonly declarations: Declarations;
  /** The `@fmmenchi/tokens` version it was made against, when the file says. */
  readonly tokensVersion?: string;
}

/**
 * Check a theme somebody else built, before anything is done with it.
 *
 * IT READS DECLARATIONS, NOT COLOURS, which is why a consumer's theme behaves like ours
 * rather than merely looking like it: a base, a ramp derived from it and a role pointing
 * at a rung are all lines, and changing the base still recomputes the rest.
 *
 * Everything but `declarations` and `tokensVersion` belongs to whoever built the file
 * and is ignored, so a builder may keep what it needs to reopen its own form.
 */
export function parseThemeFile(source: string, parsed: unknown): ThemeFile {
  const file = parsed as {
    declarations?: unknown;
    tokensVersion?: unknown;
  } | null;
  const declared = file?.declarations;

  if (!declared || typeof declared !== 'object' || Array.isArray(declared)) {
    throw new Error(
      `${source} has no "declarations" object. A theme file is ` +
        `{ "declarations": { "--fm-color-primary": "<value>", … } }; ` +
        `anything else in it is ignored.`,
    );
  }

  const entries = Object.entries(declared as Record<string, unknown>);
  if (entries.length === 0) throw new Error(`${source} declares nothing.`);

  const refuse = (bad: typeof entries, what: string) => {
    if (bad.length === 0) return;
    const names = bad.map(([name]) => name).join(', ');
    throw new Error(`${source}: these ${what}: ${names}.`);
  };
  refuse(
    entries.filter(([, value]) => typeof value !== 'string'),
    'declarations are not strings',
  );
  refuse(
    entries.filter(([name]) => !/^--fm-[a-z0-9-]+$/.test(name)),
    'are not tokens of this contract',
  );
  // The value lands inside a stylesheet: one that closes the block would write CSS
  // of its own after it.
  refuse(
    entries.filter(([, value]) => /[;{}]|\/\*/.test(value as string)),
    'values are not a single CSS value',
  );

  return {
    path: source,
    declarations: declared as Declarations,
    ...(typeof file?.tokensVersion === 'string' && {
      tokensVersion: file.tokensVersion,
    }),
  };
}

export function readThemeFile(from: string): ThemeFile {
  const path = isAbsolute(from) ? from : join(process.cwd(), from);
  try {
    return parseThemeFile(path, JSON.parse(readFileSync(path, 'utf8')));
  } catch (error) {
    if (!(error instanceof SyntaxError) && !('code' in (error as object))) {
      throw error;
    }
    throw new Error(
      `Could not read a theme from ${path}: ${(error as Error).message}`,
      { cause: error },
    );
  }
}

/** What to say when a file was made against other tokens. Empty when it was not. */
export function versionNotice(file: ThemeFile, installed: string): string {
  if (!file.tokensVersion || file.tokensVersion === installed) return '';
  return `${file.path} was made against @fmmenchi/tokens ${file.tokensVersion}, and ${installed} is installed.`;
}
