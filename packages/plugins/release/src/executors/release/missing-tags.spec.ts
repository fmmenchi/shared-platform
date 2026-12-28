import { describe, expect, it } from 'vitest';
import { missingTags } from './missing-tags';

const remote = 'aaa\trefs/tags/@x/a@1.0.0\nbbb\trefs/tags/@x/a@1.1.0\n';

describe('missingTags', () => {
  it('lists what origin has and this clone does not', () => {
    expect(missingTags(remote, '@x/a@1.0.0\n')).toEqual(['@x/a@1.1.0']);
  });

  it('ignores a tag that only exists here', () => {
    expect(missingTags(remote, '@x/a@1.0.0\n@x/a@1.1.0\nmine\n')).toEqual([]);
  });

  it('has nothing to say about a remote with no tags', () => {
    expect(missingTags('', '')).toEqual([]);
  });
});
