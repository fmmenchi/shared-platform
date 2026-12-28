import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '../..');
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'));

/**
 * The build copies other projects' code into `dist`, and the release goes by this list to
 * know that a change to one of them changes this package (`onlyChanged` in
 * `@fmmenchi/nx-release`). One
 * missing here is a fix that lands in the repository and never reaches a consumer.
 */
describe('the projects this plugin inlines', () => {
  const declared: string[] = manifest.nx.implicitDependencies;

  it('declares every workspace package it needs only to build', () => {
    const buildOnly = Object.keys(manifest.devDependencies ?? {}).filter(
      (name) => name.startsWith('@fmmenchi/'),
    );
    expect(buildOnly).not.toEqual([]);
    expect(declared).toEqual(expect.arrayContaining(buildOnly));
  });

  it('declares every project whose build it copies', () => {
    const copied = manifest.nx.targets.build.dependsOn.flatMap(
      (dependency: string | { projects: string[] }) =>
        typeof dependency === 'string' ? [] : dependency.projects,
    );
    expect(copied).not.toEqual([]);
    expect(declared).toEqual(expect.arrayContaining(copied));
  });
});
