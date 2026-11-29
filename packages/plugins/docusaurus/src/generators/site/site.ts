import {
  formatFiles,
  generateFiles,
  readJson,
  updateJson,
  type Tree,
} from '@nx/devkit';
import * as path from 'path';
import type { SiteGeneratorSchema } from './schema';

/** Whether the workspace root already says which browsers to compile for. */
function rootDeclaresBrowserslist(tree: Tree) {
  return (
    tree.exists('.browserslistrc') ||
    tree.exists('browserslist') ||
    (tree.exists('package.json') &&
      readJson(tree, 'package.json').browserslist !== undefined)
  );
}

/**
 * Scaffolds a single-instance Docusaurus site that AGGREGATES per-package docs.
 *
 * The site is a non-published app under `apps/` (`scope:app`): workspace-level
 * docs are authored in its co-located `docs/`, and each package's own `docs/`
 * folder is assembled in at build time by the `config-generator` + `sync-docs`
 * executors (the `build`/`serve` targets depend on them). The generated
 * `.gitignore` keeps the manifest and the assembled folders out of git.
 */
export async function siteGenerator(tree: Tree, options: SiteGeneratorSchema) {
  const name = options.name ?? 'docs';
  const directory = options.directory ?? `apps/${name}`;

  generateFiles(tree, path.join(__dirname, 'files'), directory, {
    packageName: options.packageName ?? name,
    title: options.title ?? name,
    url: options.url ?? 'http://localhost:3000',
    baseUrl: options.baseUrl ?? '/',
    repoUrl: options.repoUrl ?? 'https://github.com',
    directory,
  });

  // Without targets Docusaurus compiles the CSS for browserslist's defaults, which
  // flattens `oklch()` tokens to hex and rewrites `:dir()`. The nearest declaration
  // wins, so the site only declares one when there is none to inherit.
  if (!rootDeclaresBrowserslist(tree)) {
    updateJson(tree, path.join(directory, 'package.json'), (pkg) => ({
      ...pkg,
      browserslist: ['baseline widely available'],
    }));
  }

  // One sidebar-group marker per docs category — these mirror the `doc:<category>`
  // tags packages carry (see the project-doc generator). Positioned high so the
  // aggregated groups sit at the bottom of the sidebar, after the hand-authored pages.
  const categories =
    options.categories && options.categories.length > 0
      ? options.categories
      : ['libraries', 'plugins'];
  categories.forEach((category, i) => {
    tree.write(
      path.join(directory, 'docs', category, '_category_.json'),
      `${JSON.stringify(
        {
          label: category.charAt(0).toUpperCase() + category.slice(1),
          position: 90 + i,
        },
        null,
        2,
      )}\n`,
    );
  });

  // Keep the build artifacts out of workspace-wide formatting too.
  if (tree.exists('.prettierignore')) {
    const ignore = tree.read('.prettierignore', 'utf-8') ?? '';
    const entries = [`/${directory}/build`, `/${directory}/.docusaurus`].filter(
      (e) => !ignore.includes(e),
    );
    if (entries.length > 0) {
      tree.write(
        '.prettierignore',
        `${ignore.trimEnd()}\n${entries.join('\n')}\n`,
      );
    }
  }

  await formatFiles(tree);
}

export default siteGenerator;
