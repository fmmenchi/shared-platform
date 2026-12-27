import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, sep } from 'node:path';

export interface AppFile {
  readonly type: string;
  readonly body: Buffer;
}

/** The wizard's files, keyed by the path a browser asks for. */
export type AppFiles = ReadonlyMap<string, AppFile>;

const TYPES: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};

/** Copied beside the generators by this package's build. */
const shippedApp = () =>
  join(
    dirname(require.resolve('@fmmenchi/nx-theme-generator/package.json')),
    'dist/app',
  );

/**
 * READ ONCE, INTO A MAP. A request can then only name a file that is in it, so there is
 * no path to join and nothing for a `..` to escape from.
 */
export function appFiles(root = shippedApp()): AppFiles {
  if (!existsSync(join(root, 'index.html'))) {
    throw new Error(
      `The wizard is not in this build of the plugin (looked in ${root}).`,
    );
  }

  return new Map(
    readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const path = join(entry.parentPath, entry.name);
        return [
          `/${relative(root, path).split(sep).join('/')}`,
          {
            type: TYPES[extname(path)] ?? 'application/octet-stream',
            body: readFileSync(path),
          },
        ];
      }),
  );
}
