---
title: '@fmmenchi/ci'
sidebar_label: ci
sidebar_position: 0
---

# @fmmenchi/ci

`fmmenchi-notify` announces a release, or a failed run, from a CI job.

On GitHub, use the [`notify` and `notify-failure` actions](../gh-actions/reference/actions.md), which
run it for you.

- [The script](./reference/scripts.md): its inputs, and when it fails.
- [Concepts](./concepts/index.md): why it never skips in silence.

:::note[Looking for `fmmenchi-release`?]

It is now an Nx plugin, [`@fmmenchi/nx-release`](../../plugins/nx-release/index.md). To move: run
`pnpm nx add @fmmenchi/nx-release`, then update this package and the `release` action together.

:::
