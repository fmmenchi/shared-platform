import { describe, it, expect, beforeEach } from 'vitest';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import type { Tree } from '@nx/devkit';
import { siteGenerator } from './site';

describe('site generator', () => {
  let tree: Tree;

  beforeEach(() => {
    tree = createTreeWithEmptyWorkspace();
  });

  it('scaffolds the site under apps/ with co-located docs', async () => {
    await siteGenerator(tree, { name: 'docs', title: 'shared-platform' });

    const config = tree.read(
      'apps/docs/docusaurus.config.ts',
      'utf-8',
    ) as string;
    expect(config).toContain("path: 'docs'");
    expect(config).toContain("routeBasePath: '/'");
    expect(config).toContain("onBrokenLinks: 'throw'");
    expect(config).toContain("title: 'shared-platform'");

    expect(tree.exists('apps/docs/sidebars.ts')).toBe(true);
    expect(tree.exists('apps/docs/src/css/custom.css')).toBe(true);
  });

  it('wires the aggregation targets in the package.json nx block', async () => {
    await siteGenerator(tree, { name: 'docs', packageName: '@acme/docs' });
    const pkg = JSON.parse(
      tree.read('apps/docs/package.json', 'utf-8') as string,
    );

    expect(pkg.name).toBe('@acme/docs');
    expect(pkg.private).toBe(true);
    expect(pkg.nx.tags).toContain('scope:app');

    const targets = pkg.nx.targets;
    expect(targets['config-generator'].executor).toBe(
      '@fmmenchi/nx-docusaurus:config-generator',
    );
    expect(targets['sync-docs'].executor).toBe(
      '@fmmenchi/nx-docusaurus:sync-docs',
    );
    expect(targets['sync-docs'].options.targetPath).toBe('apps/docs/docs');
    expect(targets.build.dependsOn).toContain('sync-docs');
    // clear wipes the .docusaurus cache — caching it would defeat its purpose
    expect(targets.clear.options.command).toBe('docusaurus clear');
    expect(targets.clear.cache).toBe(false);
    expect(pkg.dependencies['@fmmenchi/nx-docusaurus']).toBe('workspace:*');
  });

  it('minifies with Lightning CSS', async () => {
    await siteGenerator(tree, { name: 'docs' });
    const config = tree.read(
      'apps/docs/docusaurus.config.ts',
      'utf-8',
    ) as string;
    const pkg = JSON.parse(
      tree.read('apps/docs/package.json', 'utf-8') as string,
    );

    expect(config).toContain('lightningCssMinimizer: true');
    // Docusaurus throws without the package.
    expect(pkg.devDependencies['@docusaurus/faster']).toBe(
      pkg.dependencies['@docusaurus/core'],
    );
  });

  it('declares the browsers it compiles for when the workspace does not', async () => {
    await siteGenerator(tree, { name: 'docs' });
    const pkg = JSON.parse(
      tree.read('apps/docs/package.json', 'utf-8') as string,
    );
    expect(pkg.browserslist).toEqual(['baseline widely available']);
  });

  it.each([
    ['package.json', JSON.stringify({ browserslist: ['last 1 version'] })],
    ['.browserslistrc', 'last 1 version'],
    ['browserslist', 'last 1 version'],
  ])('inherits the browsers the workspace declares in %s', async (f, text) => {
    tree.write(f, text);
    await siteGenerator(tree, { name: 'docs' });
    const pkg = JSON.parse(
      tree.read('apps/docs/package.json', 'utf-8') as string,
    );
    expect(pkg.browserslist).toBeUndefined();
  });

  it('scaffolds a landing page and the Libraries/Plugins category markers', async () => {
    await siteGenerator(tree, { name: 'docs', title: 'my-repo' });

    const landing = tree.read('apps/docs/docs/index.md', 'utf-8') as string;
    expect(landing).toContain('slug: /');
    expect(landing).toContain('# my-repo');

    expect(
      JSON.parse(
        tree.read(
          'apps/docs/docs/libraries/_category_.json',
          'utf-8',
        ) as string,
      ).label,
    ).toBe('Libraries');
    expect(
      JSON.parse(
        tree.read('apps/docs/docs/plugins/_category_.json', 'utf-8') as string,
      ).label,
    ).toBe('Plugins');
  });

  it('scaffolds a marker per category when categories are given', async () => {
    await siteGenerator(tree, {
      name: 'docs',
      categories: ['client', 'shared', 'plugins', 'ops'],
    });

    for (const category of ['client', 'shared', 'plugins', 'ops']) {
      expect(tree.exists(`apps/docs/docs/${category}/_category_.json`)).toBe(
        true,
      );
    }
    // The default starter markers are gone when categories are overridden.
    expect(tree.exists('apps/docs/docs/libraries/_category_.json')).toBe(false);
    expect(
      JSON.parse(
        tree.read('apps/docs/docs/client/_category_.json', 'utf-8') as string,
      ).label,
    ).toBe('Client');
  });

  it('gitignores the manifest so the scaffold is self-contained', async () => {
    await siteGenerator(tree, { name: 'docs' });
    const gitignore = tree.read('apps/docs/.gitignore', 'utf-8') as string;
    expect(gitignore).toContain('nx-doc-projects.json');
    expect(gitignore).toContain('build');
  });

  it('honours an explicit directory', async () => {
    await siteGenerator(tree, { name: 'site', directory: 'apps/portal' });
    expect(tree.exists('apps/portal/docusaurus.config.ts')).toBe(true);
    const pkg = JSON.parse(
      tree.read('apps/portal/package.json', 'utf-8') as string,
    );
    expect(pkg.nx.targets['sync-docs'].options.targetPath).toBe(
      'apps/portal/docs',
    );
  });
});
