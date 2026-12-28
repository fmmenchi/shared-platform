# ADR 0029 — Tooling and automation: plugins, scans, releases, announcements, shared configs

- **Status:** accepted (2026-08-16), consolidated 2026-12-28
- **Includes:** 0007 (security scan), 0030 (announcements), 0031 (SBOM), 0037 (shared configs), 0038
  (release plugin)
- **Deciders:** Fabio Menchicchi

## Context

Our plugins and CI pieces are installed by other repositories. The failures that hurt were silent: an
announcement that exited 0 without sending, a scan with no target, packages released with nothing changed
in them.

## Decision

### 1. A plugin infers facts and generates policy

If the target would be the same everywhere, infer it. If it records a choice nobody can derive, generate
it into the project's configuration, where it can be seen. **This repository is a consumer** like any
other.

- **Scan** is inferred on the workspace root.
- **SBOM** is inferred on every project with a `package.json`. Which release carries one is decided by the
  release record.

### 2. The security scan covers the whole workspace

There is one lockfile, so there is one set of dependencies. Scanning per project would repeat the same
result. Scanning container images belongs to repositories that build them.

### 3. The release is a plugin, and releases what changed

`@fmmenchi/nx-release` adds `release` and `release-preview` to the root project.

**A package is released when what a consumer installs has changed:** a releasing commit touched its files
or those of a project it inlines, or it publishes the exact version of a package being released. Dev
dependencies and range peers do not count. nx alone releases every dependent, with identical contents.

The rule is an option in `nx.json`, off by default, so CI and the preview cannot disagree. nx keeps
versions, changelogs, tags and publishing.

Rejected:

- `updateDependents: "never"` alone: measured, the dependents still came out;
- version plans: they need a file in every pull request, and pushing `main` directly skips the check;
- a plugin over `@fmmenchi/ci`: `plugins` may not depend on `ops`.

### 4. Releasing and announcing are separate

A release cannot be undone; an announcement can be retried. The release writes a neutral record of what
came out, and SBOM and announcement read it, in jobs of their own.

**An announcement is an event**, complete or refused. A missing field throws. The one green skip is a
missing Slack secret, and it says how many events were not sent. Delivery returns counts, and the build is
red when they differ.

**A step must not be able to succeed silently.** That holds for every step, not only this one.

### 5. A task on the workspace is a plugin; an event passing through is a command

Scanning and releasing have targets and options. Announcing has neither, so it is the `fmmenchi-notify`
command in `@fmmenchi/ci`.

### 6. Lint and format rules are shared; architecture is not

A rule is shared when changing it should change every repository.

| Shared                                        | Local                                              |
| --------------------------------------------- | -------------------------------------------------- |
| React, accessibility and React Compiler rules | `depConstraints`, ignores                          |
| Tailwind at-rules; values come from tokens    | which files, which token names                     |
| Prettier options                              | `.prettierignore`, rules on Tailwind class strings |

- One package per tool: `eslint-config`, `stylelint-config`, `prettier-config`. Plain JavaScript with no
  build, because lint runs before any `dist` exists.
- No options: a repository overrides locally. The nx preset is not inside.
- A rule that can turn a consumer red is a breaking change, or starts as `warn`.

## Consequences

- `nx add` is the whole setup, and a consumer's CI names no project.
- The release plugin uses nx's internal modules. Types and the contract suite are what catch an upgrade.
- The release rule trusts each manifest, so published packages run `@nx/dependency-checks`, and one that
  inlines a project must declare it.
- `nx release` typed by hand gives a different answer from CI. Use `release-preview`.
