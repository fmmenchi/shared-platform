/**
 * THE CONTRACT TEST: does the `release` target still do what `nx release` does?
 *
 * This script composes `nx release`'s three subcommands and performs the git operations itself,
 * because the combined `release()` discards the tags and notes the release record is made of,
 * exits the process when a publish fails, and publishes unconditionally. That composition buys
 * those three things and costs one: we now own an ORDER that nx could change underneath us, and
 * no type covers an order. This is the thing that covers it.
 *
 * It builds a throwaway nx workspace, runs BOTH implementations over it as a rehearsal, and
 * compares the `git` commands each says it would run. Not the logs, not the versions — the git
 * commands, because those are the release: what gets committed, what gets tagged, what gets
 * pushed, and in which order.
 *
 * It is a separate target (`nx run @fmmenchi/nx-release:contract`) rather than part of `test`, because it
 * spawns two full nx runs per scenario and the unit suite runs in milliseconds. Keeping them apart
 * keeps both readable — the same reasoning the workspace applies to the browser suite.
 *
 * The instrument this depends on is `--verbose`, which exists because of a defect it
 * would have caught on its own: nx's `gitCommit`/`gitTag` print the command only when verbose, so
 * a premature push from the version step was invisible in a normal rehearsal. That is the shape of
 * bug this test is for.
 */
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { eventsFromReleases } from '@fmmenchi/notify';

const here = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(here, '..');
const workspaceRoot = resolve(packageRoot, '../../..');
// Resolved, not joined: under pnpm `node_modules/nx` is a symlink into `.pnpm/…`, and nx's own
// exports map sends `bin/nx.js` to `dist/bin/nx.js`. A hand-built path is wrong on both counts.
const nxBin = createRequire(import.meta.url).resolve('nx/bin/nx.js');

const fixtures: string[] = [];
afterAll(() => {
  for (const dir of fixtures) rmSync(dir, { recursive: true, force: true });
});

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, { cwd, encoding: 'utf-8' });

/**
 * This repo's `node_modules`, linked entry by entry, with OUR package copied in as npm would
 * unpack it. A link to it does not do: nx follows the link out of `node_modules`, takes the
 * plugin for a local one and loads its TypeScript, which no consumer ever has.
 */
function installInto(nodeModules: string): void {
  const source = join(workspaceRoot, 'node_modules');
  mkdirSync(join(nodeModules, '@fmmenchi', 'nx-release'), { recursive: true });
  for (const entry of readdirSync(source)) {
    if (entry === '@fmmenchi') continue;
    symlinkSync(join(source, entry), join(nodeModules, entry));
  }
  for (const file of ['package.json', 'executors.json', 'dist']) {
    cpSync(
      join(packageRoot, file),
      join(nodeModules, '@fmmenchi', 'nx-release', file),
      { recursive: true },
    );
  }
}

/**
 * A throwaway nx workspace with one package, one tag to resolve the current version from, and one
 * releasable commit. `node_modules` is linked to this repo's: nx resolves its version actions
 * plugin from the workspace root, and installing into a temp dir for every scenario would make
 * this test cost minutes instead of seconds.
 */
function makeFixture(
  release: Record<string, unknown>,
  packages: string[] = ['a'],
  onlyChanged = false,
): string {
  const dir = mkdtempSync(join(tmpdir(), 'nx-release-contract-'));
  fixtures.push(dir);

  for (const name of packages) {
    mkdirSync(join(dir, 'packages', name), { recursive: true });
  }
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({ name: 'fixture', private: true }, null, 2),
  );
  // This is what makes nx discover `packages/a` as a project at all — without it every release
  // group "matches no projects" and BOTH implementations fail identically, which would be a green
  // comparison proving nothing. It has to be `pnpm-workspace.yaml` and not package.json
  // `workspaces`: nx resolves the package manager from the symlinked node_modules, sees pnpm, and
  // pnpm ignores that field.
  writeFileSync(
    join(dir, 'pnpm-workspace.yaml'),
    "packages:\n  - 'packages/*'\n",
  );
  // The plugin comes from the symlinked node_modules, built: the way a consumer loads it.
  writeFileSync(
    join(dir, 'nx.json'),
    JSON.stringify(
      {
        release,
        plugins: [{ plugin: '@fmmenchi/nx-release', options: { onlyChanged } }],
      },
      null,
      2,
    ),
  );
  // `projectType: library` is load-bearing. nx's implicit default release group takes only
  // projects whose graph node is a `lib` and is not private (`getDefaultProjects`), so without it
  // BOTH implementations die with "release group __default__ matches no projects" — equally, and
  // a comparison of two identical failures proves nothing.
  for (const name of packages) {
    writeFileSync(
      join(dir, 'packages', name, 'package.json'),
      JSON.stringify(
        {
          name: `pkg-${name}`,
          version: '1.0.0',
          nx: { projectType: 'library' },
        },
        null,
        2,
      ),
    );
  }
  installInto(join(dir, 'node_modules'));

  git(dir, 'init', '--initial-branch=main');
  git(dir, 'config', 'user.email', 'contract@example.com');
  git(dir, 'config', 'user.name', 'contract');
  git(dir, 'config', 'commit.gpgsign', 'false');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-m', 'chore: the workspace');
  git(dir, 'tag', 'pkg-a@1.0.0');
  // The same starting point in the shape a fixed group tags it: nx's workspace changelog
  // refuses to run without a previous tag matching the group's pattern.
  git(dir, 'tag', 'v1.0.0');
  git(dir, 'tag', 'app-v1.0.0');

  // The releasable change. `feat` so conventional commits resolves a minor bump.
  writeFileSync(
    join(dir, 'packages', 'a', 'index.js'),
    'export const a = 1;\n',
  );
  git(dir, 'add', '-A');
  git(dir, 'commit', '-m', 'feat(pkg-a): a thing worth releasing');

  return dir;
}

const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

/**
 * The git commands an implementation says it would run, in order.
 *
 * Both sides print them through the same nx helpers under `--dry-run --verbose`, which is what
 * makes the two comparable at all: this is nx's own rendering of its own intent, not either
 * implementation describing itself.
 */
function gitCommandsOf(output: string): string[] {
  return output
    .replace(ANSI, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^git (add|commit|tag|push)\b/.test(line));
}

const run = (cmd: string[], cwd: string, env: Record<string, string> = {}) => {
  try {
    return execFileSync(process.execPath, cmd, {
      cwd,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        // This suite is itself an nx task: what nx told it about THIS workspace must not reach
        // a run in another one.
        ...Object.fromEntries(
          Object.entries(process.env).filter(([key]) => !key.startsWith('NX_')),
        ),
        // A daemon started in a temp workspace outlives the test and answers for the wrong root.
        NX_DAEMON: 'false',
        CI: 'true',
        ...env,
      },
    });
  } catch (error) {
    const e = error as { stdout?: string; stderr?: string; message: string };
    throw new Error(
      `command failed: node ${cmd.join(' ')}\n--- stdout\n${e.stdout ?? ''}\n--- stderr\n${e.stderr ?? ''}`,
      { cause: error },
    );
  }
};

const preview = (dir: string, ...args: string[]) =>
  run(
    [
      nxBin,
      'run',
      'fixture:release-preview',
      '--resultFile=release-result.json',
      // Or nx prints a summary and keeps the task's own output in a file.
      '--output-style=static',
      ...args,
    ],
    dir,
  );

const ours = (dir: string) => gitCommandsOf(preview(dir, '--verbose'));

// `--skip-publish` and not `--yes`: nx rejects the pair as mutually exclusive, and skipping the
// publish is what keeps the two sides comparable — this test is about git, not registries.
const theirs = (dir: string) =>
  gitCommandsOf(
    run([nxBin, 'release', '--dry-run', '--verbose', '--skip-publish'], dir),
  );

describe('the release target agrees with `nx release`', () => {
  // THE CASE THE RECORD USED TO DIE ON. nx's `projectChangelogs` defaults to false, so this
  // workspace produces no changelog files — the shape where nx's changelog step has nothing to
  // commit and `commitChanges` throws on an empty list. Both implementations must still stage the
  // version bump, commit it and tag it.
  it('on nx default changelog config (no changelog files)', () => {
    const dir = makeFixture({
      projectsRelationship: 'independent',
      releaseTag: { pattern: '{projectName}@{version}' },
      git: { commit: true, tag: true },
      version: {
        conventionalCommits: true,
        fallbackCurrentVersionResolver: 'disk',
      },
    });

    const mine = ours(dir);
    expect(mine).toEqual(theirs(dir));
    // Non-vacuity: a run where neither side touched git would compare equal and prove nothing.
    expect(mine.some((c) => c.startsWith('git commit'))).toBe(true);
    expect(mine.some((c) => c.startsWith('git tag'))).toBe(true);
  });

  // The other half: changelog files ARE configured, so the changelog step writes and stages one
  // and it must land in the same single commit as the version bump.
  it('with project changelogs written to disk', () => {
    const dir = makeFixture({
      projectsRelationship: 'independent',
      releaseTag: { pattern: '{projectName}@{version}' },
      git: { commit: true, tag: true },
      version: {
        conventionalCommits: true,
        fallbackCurrentVersionResolver: 'disk',
      },
      changelog: {
        workspaceChangelog: false,
        projectChangelogs: {
          createRelease: false,
          file: '{projectRoot}/CHANGELOG.md',
        },
      },
    });

    const mine = ours(dir);
    expect(mine).toEqual(theirs(dir));
    expect(mine.some((c) => c.includes('CHANGELOG.md'))).toBe(true);
  });

  // THE PUSH, the one operation whose place in the order has already been got wrong, twice here
  // and once upstream. The version step falls back to the resolved `release.version.git.push`,
  // which INHERITS the consumer's top-level `push`: not told `gitPush: false`, it pushes right
  // after staging the bumps — before the release commit exists and before anything is tagged, so
  // `--follow-tags` carries nothing. `nx release` did exactly that until nx 24.1, and this
  // scenario pinned the divergence; it agrees now, so both are held to the one order.
  it('pushes ONCE and LAST, as nx release does', () => {
    const dir = makeFixture({
      projectsRelationship: 'independent',
      releaseTag: { pattern: '{projectName}@{version}' },
      git: { commit: true, tag: true, push: true },
      version: {
        conventionalCommits: true,
        fallbackCurrentVersionResolver: 'disk',
      },
    });

    const mine = ours(dir);
    expect(mine).toEqual(theirs(dir));
    // Equal is not enough: both pushing early would compare equal too.
    expect(mine.map((c) => c.split(' ').slice(0, 2).join(' '))).toEqual([
      'git add',
      'git commit',
      'git tag',
      'git push',
    ]);
  });

  // A FIXED GROUP: one tag for the whole set, one record per project. The record is right to
  // list them all — publishing needs each one — and everything that read it used to fan one
  // release out once per project: two announcements here, fourteen in the workspace that
  // reported it. Only `pkg-a` has a commit of its own; `pkg-b` is released because the group is.
  it('records a fixed group per project, and announces it once', () => {
    const dir = makeFixture(
      {
        // A NAMED group, on purpose: nx tags it from the group's own pattern
        // (`app-v{version}`) and stamps the workspace changelog from the top-level one
        // (`v{version}`). The unnamed default group is the one shape where those are the same
        // field, and a scenario on it proved nothing about the tag the notes are matched by.
        groups: {
          app: { projects: ['pkg-a', 'pkg-b'], projectsRelationship: 'fixed' },
        },
        git: { commit: true, tag: true },
        version: {
          conventionalCommits: true,
          fallbackCurrentVersionResolver: 'disk',
        },
        changelog: {
          // A file, because nx renders no workspace changelog at all for a config that
          // asks for neither a file nor a hosted release — measured: the record came back
          // with no `workspace` in it.
          workspaceChangelog: {
            createRelease: false,
            file: '{workspaceRoot}/CHANGELOG.md',
          },
        },
      },
      ['a', 'b'],
    );

    expect(ours(dir)).toEqual(theirs(dir));

    const record = JSON.parse(
      readFileSync(join(dir, 'release-result.json'), 'utf-8'),
    );
    expect(record.releases.map((r: { project: string }) => r.project)).toEqual([
      'pkg-a',
      'pkg-b',
    ]);
    expect(new Set(record.releases.map((r: { tag: string }) => r.tag))).toEqual(
      new Set(['app-v1.1.0']),
    );

    const events = eventsFromReleases(record.releases, {
      app: 'fixture',
      workspace: record.workspace,
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ app: 'fixture', version: '1.1.0' });
    // The workspace changelog reached the announcement, under the tag that was cut.
    expect(events[0]?.kind === 'release' && events[0].body).toContain(
      'a thing worth releasing',
    );
  });
});

/**
 * `onlyChanged`, the one place this plugin answers differently from `nx release` on
 * purpose. `lib` changes; what else goes out depends on HOW each of the others names it.
 */
describe('onlyChanged releases what a consumer would receive differently', () => {
  const release = {
    projectsRelationship: 'independent',
    releaseTag: { pattern: '{projectName}@{version}' },
    git: { commit: true, tag: true },
    version: {
      conventionalCommits: true,
      fallbackCurrentVersionResolver: 'disk',
    },
  };

  function makeDependents(onlyChanged: boolean): string {
    const dir = makeFixture(
      release,
      ['a', 'dev', 'range', 'dep', 'top', 'inlines'],
      onlyChanged,
    );
    const manifest = (name: string, extra: Record<string, unknown>) => {
      const file = join(dir, 'packages', name, 'package.json');
      const current = JSON.parse(readFileSync(file, 'utf-8'));
      writeFileSync(file, JSON.stringify({ ...current, ...extra }, null, 2));
    };
    const onA = { 'pkg-a': 'workspace:*' };
    manifest('dev', { devDependencies: onA });
    manifest('range', {
      peerDependencies: { 'pkg-a': '>=1.0.0' },
      devDependencies: onA,
    });
    manifest('dep', { dependencies: onA });
    manifest('top', { dependencies: { 'pkg-dep': 'workspace:*' } });
    manifest('inlines', {
      devDependencies: onA,
      nx: { projectType: 'library', implicitDependencies: ['pkg-a'] },
    });
    git(dir, 'add', '-A');
    git(dir, 'commit', '-m', 'chore: who depends on whom');
    for (const name of ['a', 'dev', 'range', 'dep', 'top', 'inlines']) {
      git(dir, 'tag', '-f', `pkg-${name}@1.0.0`);
    }
    return dir;
  }

  const commit = (dir: string, file: string, message: string) => {
    writeFileSync(join(dir, file), `// ${message}\n`);
    git(dir, 'add', '-A');
    git(dir, 'commit', '-m', message);
  };

  const released = (dir: string): string[] => {
    preview(dir);
    return JSON.parse(readFileSync(join(dir, 'release-result.json'), 'utf-8'))
      .releases.map((r: { project: string }) => r.project)
      .sort();
  };

  it('leaves out the packages that only develop against it, or accept it by range', () => {
    const dir = makeDependents(true);
    commit(dir, 'packages/a/index.js', 'fix(pkg-a): a repair');

    expect(released(dir)).toEqual([
      'pkg-a',
      'pkg-dep',
      'pkg-inlines',
      'pkg-top',
    ]);
  });

  // Non-vacuity for the one above: this is the cascade it narrows.
  it('releases every dependent when it is off, as nx does', () => {
    const dir = makeDependents(false);
    commit(dir, 'packages/a/index.js', 'fix(pkg-a): a repair');

    expect(released(dir)).toEqual([
      'pkg-a',
      'pkg-dep',
      'pkg-dev',
      'pkg-inlines',
      'pkg-range',
      'pkg-top',
    ]);
  });

  it('releases nothing when no package changed, rather than everything', () => {
    const dir = makeDependents(true);
    commit(dir, 'packages/a/index.js', 'chore(pkg-a): no release');

    expect(released(dir)).toEqual([]);
  });
});
