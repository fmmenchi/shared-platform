import type { ThemeHost } from './theme-host';

function download(name: string, contents: unknown): void {
  const url = URL.createObjectURL(
    new Blob([`${JSON.stringify(contents, null, 2)}\n`], {
      type: 'application/json',
    }),
  );
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

/**
 * The app on its own: the tokens it was built with, and files to download.
 *
 * TWO FILES, because a theme is two themes and the generator's `--from` reads one
 * `[data-theme]` block per file. Both from one gesture, which a browser may ask about
 * once ("download multiple files?") — the alternative was two buttons for a pair a
 * person always wants together.
 */
export const standaloneHost: ThemeHost = {
  kind: 'standalone',
  reference: (bundled) => bundled(),
  deliver: async (name, { light, dark }) => {
    download(`${name}.theme.json`, light);
    download(`${name}-dark.theme.json`, dark);
    return { status: 'delivered' };
  },
};
