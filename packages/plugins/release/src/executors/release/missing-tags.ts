import { execFileSync } from 'node:child_process';

/** The tags `git ls-remote --tags --refs` lists that this clone does not have. */
export function missingTags(lsRemote: string, local: string): string[] {
  const here = new Set(local.split('\n'));
  return lsRemote
    .split('\n')
    .map((line) => line.split('refs/tags/')[1])
    .filter((tag) => tag && !here.has(tag));
}

/**
 * Every version is counted from the last tag, so a clone behind on tags previews releases that
 * already happened. A warning and not a fetch: a preview changes nothing, tags included.
 */
export function warnAboutMissingTags(cwd: string): void {
  const git = (...args: string[]) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf-8',
      timeout: 15_000,
      stdio: ['ignore', 'pipe', 'ignore'],
      // Never stop to ask for a password: this is only a check.
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
  let missing: string[];
  try {
    missing = missingTags(
      git('ls-remote', '--tags', '--refs', 'origin'),
      git('tag', '--list'),
    );
  } catch {
    console.warn(
      'nx-release: could not compare the local tags with origin. If they are behind, so is this preview.',
    );
    return;
  }
  if (missing.length === 0) return;
  console.warn(
    `nx-release: ${missing.length} tag(s) on origin are not in this clone (${missing.slice(0, 3).join(', ')}${missing.length > 3 ? ', …' : ''}). ` +
      'This preview may list releases that already happened: run `git fetch --tags` first.',
  );
}
