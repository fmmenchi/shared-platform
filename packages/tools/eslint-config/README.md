# @fmmenchi/eslint-config

The ESLint rules every fmmenchi repository shares. One entry point today: **`/react`**, the React,
accessibility and React Compiler rules.

```bash
pnpm add -D @fmmenchi/eslint-config
```

```js
// eslint.react.mjs, at the repository root
import reactConfig from '@fmmenchi/eslint-config/react';
import nx from '@nx/eslint-plugin';

export default [...nx.configs['flat/react'], ...reactConfig];
```

Every project that renders JSX spreads that file instead of `nx.configs['flat/react']`. The order
matters: on ESLint 10 the Nx preset trims `react-hooks` to two rules, and the last one wins.

## What the repository still owns

- **`eslint` and `eslint-plugin-react-hooks`** are peers. ESLint refuses two different objects under
  one plugin name, and Nx registers `react-hooks` too.
- **Remove** `eslint-plugin-react`, `eslint-plugin-jsx-a11y` and `@eslint/compat` from the manifest:
  they come with this package.
- **The unmet peer**, in `pnpm-workspace.yaml`, until the two plugins support ESLint 10:

  ```yaml
  peerDependencyRules:
    allowedVersions:
      'eslint-plugin-react>eslint': '10'
      'eslint-plugin-jsx-a11y>eslint': '10'
  ```

- **The lint cache key.** Nx's inferred `lint` inputs name only `eslint`: add this package, or a bump
  is served a cached result.
- Module boundaries, ignores and Tailwind rules. They describe one repository.

## Releasing a change

A rule that can turn a consumer's CI red is a breaking change, or lands as `warn` first.

The [package page](./docs/index.md) has the full reference. Decision:
[ADR-0037](../../../apps/docusaurus/docs/adr/0037-shared-lint-and-format-configs.md).
