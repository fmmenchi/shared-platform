# ADR 0038 — The release is an Nx plugin, and releases what changed

- **Status:** accepted (2026-12-28)
- **Date:** 2026-12-28
- **Deciders:** Fabio Menchicchi

## Context and problem statement

A fix in `@fmmenchi/theme` released `tokens`, `ui` and both ports with identical tarballs. nx
attributes a commit to every dependent of the project it touched, and its graph does not tell a
dependency from a dev dependency. Nothing announced it: the packages simply came out.

The script that runs our releases was a file in `@fmmenchi/ci`. Rehearsing it meant a path into
`node_modules` and two environment variables, and what CI had switched on was written in a workflow
nobody reads on a laptop.

## Decision

1. **A package is released when what a consumer installs has changed.** A releasing commit touched its
   files or those of a project it inlines, or it publishes the exact version of a package being
   released. Dev dependencies and range peers do not count.
2. **The release is a plugin, `@fmmenchi/nx-release`**, in `packages/plugins/release`. It infers
   `release` and `release-preview` on the root project.
3. **The rule is an option in `nx.json`, off by default.** Installing the plugin does not change what
   a workspace releases, and the preview and CI cannot disagree.
4. **nx keeps the rest**: versions, changelogs, tags, publishing.

This moves one of the two CI doors [ADR-0030](./0030-an-announcement-is-an-event.md) gave
`@fmmenchi/ci`. Everything else in it stands, and `fmmenchi-notify` stays there.

## Alternatives considered

- **Leave nx as it is.** Nothing breaks, but every private fix costs versions, announcements and
  upgrades with nothing in them.
- **`updateDependents: "never"` alone.** Measured: the dependents still came out, because the commit had
  already been attributed to them.
- **Version plans.** Standard, and measured to work. They need a file in every pull request that
  releases, and merging locally and pushing `main` skips the check that the file is there.
- **A plugin over `@fmmenchi/ci`.** `plugins` may not depend on `ops`, and two packages would have to
  move together.

## Consequences

- Other repositories move with three steps: `nx add @fmmenchi/nx-release`, the new `@fmmenchi/ci`, the
  new `release` action. Whoever stays on the old versions keeps the old script.
- The plugin uses nx's internal modules. Types and the contract suite are what catch an upgrade.
- The rule trusts each manifest, so every published package runs `@nx/dependency-checks`, and one that
  inlines a project must declare it.
- `nx release` typed by hand gives a different answer from CI.
