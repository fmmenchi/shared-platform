# Commits, branching & release — agent rules

## General

- **Always wait for green PR CI before any merge — no exceptions.** CI pending/failing → report
  and stop, even if the merge was requested.

## Conventional Commits — mandatory (they drive `nx release`)

- `feat:` → minor · `fix:` → patch · `feat!:`/`BREAKING CHANGE:` → major ·
  `build: ci: chore: refactor: docs: test: style: perf:` → no release.
- Enforced by commitlint via husky `commit-msg`; subject lowercase. Hooks skipped in CI
  (`HUSKY=0`).
- Humans commit with `git cz`; agents write the conventional message directly.

## Branching — trunk-based

- `main` is the only long-lived branch: short-lived branch → PR → merge → delete. No `develop`.
- Branch names: `<type>/<kebab-description>[-<issue-number>]` — enforced by the husky `pre-push`
  hook (`main` exempt).
- **Consolidate before merging:** rework the branch into a few self-contained conventional
  commits (`git reset --soft` + regrouped commits, or interactive rebase; force-push).
- **Merge with a merge commit — never fast-forward, never rebase-merge, never squash**
  (`gh pr merge --merge`; `nx release` reads the individual commits).
- **Never merge a PR autonomously** — only on the user's explicit command.

## Release model — independent per package, automated in CI

- `projectsRelationship: "independent"`; tags `{projectName}@{version}`; per-project
  `CHANGELOG.md` + GitHub Release; `preVersionCommand` builds all.
- **Automated:** every green push to `main` runs the `release` job in `.github/workflows/ci.yml`
  (serialized by a `concurrency` group). Auth is the built-in `GITHUB_TOKEN`
  (`contents:write` + `packages:write`) — no PAT.
- **The release is `@fmmenchi/nx-release`**, an Nx plugin that infers `release` and `release-preview`
  on the root project (ADR-0029). CI runs the first; both read the same options in `nx.json`.
- **A package is released when what a consumer installs has changed** (`onlyChanged: true`). Since its
  last tag, either a releasing commit touched its own files or those of a project it inlines, or it
  publishes the exact version (`workspace:*`) of a package being released. Dev dependencies and peers
  written as a range do not count, and a commit that touches only root files (`nx.json`, the lockfile)
  releases nothing. A package that **inlines** another project must list it under
  `nx.implicitDependencies`, or changes there never ship: today that is `@fmmenchi/nx-theme-generator`,
  and its spec checks it. Plain `nx release` still releases every dependent.
- **`git.commit: true` — the version bumps are committed back to `main`**, with `[skip ci]` in the
  message so the release does not re-trigger CI. nx pushes commit and tags in a single
  `git push --follow-tags --atomic`: a rejected push (a merge landed mid-run) leaves NOTHING behind,
  and the next release recomputes the same versions from the tags.

  It was `false` for a long time, and that was a silent defect rather than a preference. nx writes
  each new version into its `package.json` during the run; with nothing committed, every manifest in
  the repo stayed at `0.0.1` forever and the truth lived only in the tags. Everything that ASKS NX
  was fine. Everything that READS THE DISK was wrong — and `pnpm publish` is what substitutes a
  `workspace:*` dependency, off the disk. Four consecutive `@fmmenchi/ci` releases therefore shipped
  declaring `"@fmmenchi/notify": "0.0.1"`, a version that has never been published; a consumer could
  only install them with a `pnpm-workspace.yaml` override. Only `ci@0.0.13` was correct, because it
  happened to be released in the same run as notify — which is the whole diagnosis in one data point.

  The alternative (keep the manifests frozen and set `preserveLocalDependencyProtocols: false`) was
  measured and works, but it makes `pnpm` resolve the dependency from the REGISTRY at version time —
  a version that has not been published yet in the same run. Committing the bumps removes the class
  instead of routing around it.

- The current version is resolved from the tag (`conventionalCommits`), `fallbackCurrentVersionResolver: disk`
  otherwise — so a manifest and its tag can disagree without breaking a release. `CHANGELOG.md` files
  are written per project and committed with the bumps.
- **`versionActionsOptions.skipLockFileUpdate: true`**, and measured before switching it off: nx's
  lockfile step re-runs `pnpm install --lockfile-only`, which for a workspace version bump changes
  NOTHING semantic (local deps are `link:` entries) and rewrites all ~14k lines out of Prettier
  shape. Committed, that lockfile would turn the next push's `format:check --all` red — a red gate
  on a file no human touched. Skipped, `format:check` is green with nx's own writes in the tree,
  which was verified rather than assumed.
- **The git flags come from `nx.json`, not from the plugin.** The subcommand APIs refuse to run
  beside a top-level `release.git` unless `gitCommit`/`gitTag`/`stageChanges` are passed explicitly,
  so the plugin reads the config nx resolved and passes it through. It used to hardcode them,
  which silently overrode a consumer that keeps `commit: false` — a published script may choose the
  order of the steps, never whether another repo's trunk receives commits.
- **Slack, from its own job.** A GitHub Release created with `GITHUB_TOKEN` does NOT trigger
  `on: release` workflows, so the pipeline announces the releases itself — in an `announce` job that
  `needs: release` and reads the release record from an artifact. One message per released tag,
  and the job is RED when a message it was asked to send did not arrive. Secrets
  `SLACK_BOT_TOKEN`/`SLACK_CHANNEL_ID` absent → skips green, with a `::notice::` saying how many were
  not sent. Announcing is a separate job precisely so it can be re-run without re-releasing.

## Publishing — GitHub Packages

- Registry `https://npm.pkg.github.com`; scope stays `@fmmenchi` (owner-bound); root `.npmrc`
  maps it.
- Publishable package: `publishConfig`, `repository` with `directory`, `files: ["dist"]`, no
  `private`.
- **A publishable manifest never names a private workspace package** under `dependencies`,
  `peerDependencies` or `optionalDependencies` — `pnpm publish` rewrites `workspace:*` into a
  version that is not on the registry, and the consumer's install 404s (`@fmmenchi/ui@0.7.20` did,
  on `@fmmenchi/theme`). Dev-only use goes under `devDependencies`; shipped use is bundled, as
  `@fmmenchi/nx-theme-generator` does. The `fmmenchi/no-private-dependency` lint rule
  (`tools/eslint/`) fails the gate on it, reading each manifest through the same link publish does.
- Publish auth: token with `write:packages` (`NODE_AUTH_TOKEN`, or Actions `GITHUB_TOKEN`).

## Commands

```bash
git fetch --tags && pnpm nx run @fmmenchi/source:release-preview --output-style=static
                                     # what CI would release right now; changes nothing
```

Do not release by hand with `pnpm nx release`: it ignores `onlyChanged` and releases every dependent.
There is no preview job on pull requests; run the command above.
