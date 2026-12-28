import { describe, expect, it } from 'vitest';
import { releaseTargets } from './create-nodes';

describe('releaseTargets', () => {
  it('infers a release and its preview', () => {
    const targets = releaseTargets();
    expect(Object.keys(targets)).toEqual(['release', 'release-preview']);
    expect(targets['release'].options.dryRun).toBeUndefined();
    expect(targets['release-preview'].options.dryRun).toBe(true);
  });

  it('gives both the same policy, or the preview would lie', () => {
    for (const target of Object.values(releaseTargets({ onlyChanged: true }))) {
      expect(target.options.onlyChanged).toBe(true);
    }
  });

  it("leaves nx's own selection in place unless asked", () => {
    expect(releaseTargets().release.options.onlyChanged).toBe(false);
  });

  it('is never cached', () => {
    expect(
      Object.values(releaseTargets()).every((t) => t.cache === false),
    ).toBe(true);
  });
});
