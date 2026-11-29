---
title: '@fmmenchi/stylelint-config'
sidebar_label: stylelint-config
sidebar_position: 1
---

# @fmmenchi/stylelint-config

The Stylelint rules every fmmenchi repository shares: a base for every stylesheet, and the token
rules for component styles.

What is shared and what stays in a repository is decided in
[ADR-0037](../../adr/0037-shared-lint-and-format-configs.md).

## Install

```bash
pnpm add -D @fmmenchi/stylelint-config
pnpm remove stylelint-config-recommended stylelint-declaration-strict-value
```

The removed two come with the package. `stylelint` 18 is a **peer** and stays in your manifest.

## Use

```json
// .stylelintrc.json
{
  "extends": ["@fmmenchi/stylelint-config"],
  "overrides": [
    {
      "files": ["libs/ui/src/**/*.module.css"],
      "extends": ["@fmmenchi/stylelint-config/tokens"]
    }
  ]
}
```

**You name the files for `/tokens`.** The stylesheet that defines the tokens has to break every rule
in it, and only the repository knows which one that is.

## What each entry contains

| Entry     | Rule                                                                                 |
| --------- | ------------------------------------------------------------------------------------ |
| (default) | `stylelint-config-recommended`                                                       |
| (default) | the at-rules Tailwind adds are known: `@apply`, `@theme`, `@utility`, `@variant`, …  |
| `/tokens` | no hex colours                                                                       |
| `/tokens` | colours, `fill`, `stroke` and the `font-*` family, size and weight come from a token |
| `/tokens` | no raw durations (`ms`, `s`) and no `cubic-bezier` in `transition` and `animation`   |

`/tokens` accepts the CSS-wide keywords, `transparent`, `currentColor` and the forced-colors system
colours (`Canvas`, `ButtonText`, …). It also accepts **functions**, so `var(--x)` passes and so does
`oklch(…)`: a repository that wants raw colour functions refused adds its own
`function-disallowed-list`.

### Add your own rules

Put them beside the `extends`; they win over the preset:

```json
{
  "files": ["libs/ui/src/**/*.module.css"],
  "extends": ["@fmmenchi/stylelint-config/tokens"],
  "rules": { "function-disallowed-list": ["rgb", "hsl", "oklch"] }
}
```

## Boundaries

- **No token names.** The messages do not say which custom property to use: prefixes are the
  repository's.
- **Not Tailwind classes in JSX.** Stylelint does not read them; an ESLint rule in the repository does.
