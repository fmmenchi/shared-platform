import { describe, expect, it } from 'vitest';
import { pinnedPackages, projectsToRelease } from './changed-projects';

describe('pinnedPackages', () => {
  it('counts what publishing replaces with the version of the day', () => {
    expect(
      pinnedPackages({
        dependencies: { a: 'workspace:*', lodash: '^4.0.0' },
        optionalDependencies: { b: 'workspace:*' },
        peerDependencies: { c: 'workspace:*', d: 'workspace:^' },
      }),
    ).toEqual(['a', 'b', 'c', 'd']);
  });

  it('ignores a range, which already accepts the next version', () => {
    expect(
      pinnedPackages({
        peerDependencies: { ui: '>=0.0.0', tokens: 'workspace:>=0.0.44' },
      }),
    ).toEqual([]);
  });

  it('ignores dev dependencies', () => {
    const manifest = {
      dependencies: {},
      devDependencies: { theme: 'workspace:*' },
    };
    expect(pinnedPackages(manifest)).toEqual([]);
  });
});

describe('projectsToRelease', () => {
  const candidate = (name: string, changed: boolean, ...pins: string[]) => ({
    name,
    changed,
    pins,
  });

  it('releases what changed and nothing that merely sits beside it', () => {
    expect(
      projectsToRelease([
        candidate('theme', true),
        candidate('tokens', false),
        candidate('ui', false, 'tokens'),
      ]),
    ).toEqual(['theme']);
  });

  // Listed top-down, so one pass over the list is not enough to reach `app`.
  it('follows a pin through every level', () => {
    expect(
      projectsToRelease([
        candidate('app', false, 'ui'),
        candidate('ui', false, 'tokens'),
        candidate('tokens', true),
        candidate('other', false),
      ]),
    ).toEqual(['app', 'ui', 'tokens']);
  });

  it('ends on a cycle', () => {
    expect(
      projectsToRelease([
        candidate('a', true, 'b'),
        candidate('b', false, 'a'),
      ]),
    ).toEqual(['a', 'b']);
  });

  it('selects nothing when nothing changed', () => {
    expect(projectsToRelease([candidate('a', false, 'b')])).toEqual([]);
  });
});
