---
title: '@fmmenchi/prettier-config'
sidebar_label: prettier-config
sidebar_position: 2
---

# @fmmenchi/prettier-config

The Prettier options every fmmenchi repository shares.

What is shared and what stays in a repository is decided in
[ADR-0037](../../adr/0037-shared-lint-and-format-configs.md).

## Install

```bash
pnpm add -D @fmmenchi/prettier-config
```

`prettier` 3 is a **peer** and stays in your manifest.

## Use

The whole `.prettierrc` is one string, quotes included:

```json
"@fmmenchi/prettier-config"
```

Then format once, in a commit of its own:

```bash
pnpm nx format:write --all
```

## Options

| Option        | Value  |
| ------------- | ------ |
| `singleQuote` | `true` |

Everything else is Prettier's default.

## Override an option

A string cannot be extended. Use a module instead:

```js
// prettier.config.mjs, in place of .prettierrc
import shared from '@fmmenchi/prettier-config';

export default { ...shared, printWidth: 100 };
```

An override gives up what the package is for, so prefer changing the shared value.

## Boundaries

- **`.prettierignore` stays in the repository.** It lists that repository's generated files.
- **Changing an option is a breaking change**, always: it reformats every consumer.
