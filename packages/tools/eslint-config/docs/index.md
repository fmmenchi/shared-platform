---
title: '@fmmenchi/eslint-config'
sidebar_label: eslint-config
sidebar_position: 0
---

# @fmmenchi/eslint-config

The ESLint rules every fmmenchi repository shares, as flat configs. One entry point today:
**`/react`**, the React, accessibility and React Compiler rules.

What is shared and what stays in a repository is decided in
[ADR-0037](../../adr/0037-shared-lint-and-format-configs.md).

## The problem

Nx 24.1's ESLint 10 migration removes `eslint-plugin-react` and `eslint-plugin-jsx-a11y`, which have
no release for ESLint 10, and its `flat/react` preset trims `react-hooks` to two rules. Nothing turns
red: a rule that is not there reports nothing. This package puts them back, once.

## Install

```bash
pnpm add -D @fmmenchi/eslint-config
pnpm remove eslint-plugin-react eslint-plugin-jsx-a11y @eslint/compat
```

The removed three come with the package. `eslint` 10 and `eslint-plugin-react-hooks` 7 are **peers**
and stay in your manifest.

Until the two plugins support ESLint 10, allow their unmet peer:

```yaml
# pnpm-workspace.yaml
peerDependencyRules:
  allowedVersions:
    'eslint-plugin-react>eslint': '10'
    'eslint-plugin-jsx-a11y>eslint': '10'
```

## Use

Compose it once, at the repository root:

```js
// eslint.react.mjs
import reactConfig from '@fmmenchi/eslint-config/react';
import nx from '@nx/eslint-plugin';

export default [...nx.configs['flat/react'], ...reactConfig];
```

Then spread that file in every project that renders JSX, **instead of** `nx.configs['flat/react']`:

```js
// apps/web/eslint.config.mjs
import baseConfig from '../../eslint.config.mjs';
import reactConfig from '../../eslint.react.mjs';

export default [...reactConfig, ...baseConfig];
```

**The order matters.** Nx's preset sets two of the `react-hooks` rules too, and the last one wins.

Composing at the root also keeps the package out of each project's dependencies in the Nx graph.

### Make a bump invalidate the lint cache

Nx's inferred `lint` inputs name only `eslint.config.mjs` and `eslint` itself, so an edit to the
shared file, or a new version of this package, would be served a cached result:

```json
// nx.json
"targetDefaults": {
  "lint": {
    "inputs": [
      "default",
      "^default",
      "{workspaceRoot}/eslint.config.mjs",
      "{workspaceRoot}/eslint.react.mjs"
    ]
  }
}
```

With no `externalDependencies` key, every dependency is hashed.

### Override a rule

There are no options. Add a block after the spread, in your own config:

```js
export default [
  ...reactConfig,
  { files: ['**/*.tsx'], rules: { 'react/jsx-no-useless-fragment': 'off' } },
];
```

## What `/react` contains

| Plugin        | Rules                                                       | How it runs on ESLint 10                          |
| ------------- | ----------------------------------------------------------- | ------------------------------------------------- |
| `react`       | the ones Nx applies below ESLint 10                         | through `fixupPluginRules` from `@eslint/compat`  |
| `jsx-a11y`    | the ones Nx applies below ESLint 10                         | through `fixupPluginRules` from `@eslint/compat`  |
| `react-hooks` | `recommended-latest`, which includes React Compiler's rules | natively; a peer, because Nx registers it as well |

## Troubleshooting

- **`Cannot redefine plugin "react-hooks"`** — two copies are installed. Keep one version in the
  repository: ESLint refuses two different objects under one plugin name.
- **`contextOrFilename.getFilename is not a function`** — one of the two plugins is loaded without the
  adapter, usually by an import left in a project's own config.
- **No `jsx-a11y` report at all** — the project still spreads `nx.configs['flat/react']` alone.

## Boundaries

- **Not Nx's preset.** You spread it, so this package has no Nx version of its own. It sets no parser
  either: without a preset that reads JSX, ESLint stops at the first `<`.
- **Not your architecture.** Module boundaries, ignores and Tailwind rules describe one repository.
- **The adapter is temporary.** [Known issues](../../known-issues.md) says what retires it.
