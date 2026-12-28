---
title: '@fmmenchi/nx-release'
sidebar_label: nx-release
sidebar_position: 0
---

# @fmmenchi/nx-release

`nx release` as two targets on the workspace root project: `release-preview`, which changes nothing,
and `release`, which CI runs. Versions, changelogs, tags and publishing are nx's own.

## Install

```bash
pnpm nx add @fmmenchi/nx-release
```

It installs the package and registers it in `nx.json`. Already installed? Run
`pnpm nx g @fmmenchi/nx-release:init`.

## Prerequisites

- An Nx workspace with a `release` section in `nx.json` and conventional commits.
- In CI, `contents: write` for tags and releases, `packages: write` to publish.

## 🚀 Guides

- [Preview a release](./guides/preview-a-release.md)
- [Release from CI](./guides/release-from-ci.md)

## 📚 Reference

- [Targets, options and the record](./reference/targets.md)

## 🏗 Concepts

- [Concepts](./concepts/index.md): what `onlyChanged` leaves out and why, and why nx's own command is
  not enough.
