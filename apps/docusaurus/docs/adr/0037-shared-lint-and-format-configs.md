# ADR 0037 — Lint and format policy is shared; project architecture is not

- **Status:** proposed
- **Date:** 2026-11-28
- **Deciders:** Fabio Menchicchi

## Context and problem statement

Nx 24.1's ESLint 10 migration removes `eslint-plugin-react` and `eslint-plugin-jsx-a11y`, and its
`flat/react` preset trims `react-hooks` to two rules. Three repositories hit it, and each wrote the
same file to put the rules back. The copies had diverged before any of them was merged:
`recommended-latest` in one, `recommended` in another.

Nx owns the tools, their versions and its own presets. It carries no policy of ours between
repositories.

## Decision

**A rule is shared when changing it should change every repository.** What describes one repository
stays there.

| Shared                                        | Local                                  |
| --------------------------------------------- | -------------------------------------- |
| React, accessibility and React Compiler rules | `depConstraints`, ignores              |
| Tailwind at-rules; values come from tokens    | which files, which token names         |
| Prettier options                              | `.prettierignore`                      |
| —                                             | ESLint rules on Tailwind class strings |

1. **One package per tool**, in `packages/tools/`: `@fmmenchi/eslint-config`,
   `@fmmenchi/stylelint-config`, `@fmmenchi/prettier-config`. Different tools, different peers.
2. **Subpath exports, no options.** A repository that wants something else overrides it locally.
3. **Plain JavaScript, no build.** Lint and format run on a fresh checkout, before any `dist` exists.
4. **The Nx preset is not inside.** The consumer spreads it, so the package has no Nx version of its
   own.
5. **A rule that can turn a consumer red is a breaking change**, or lands as `warn` first.

## Considered and left out

- **Playwright, commitlint, base TypeScript:** one line each, or already what a preset gives.
- **Baseline:** only this repository uses it. It becomes an `eslint-config` export when a second does.
- **An Nx plugin with migrations:** it would rewrite the consumers' config files too. Too much
  machinery for three presets.

## Consequences

- Each repository still runs `nx migrate`. What stops is restoring the rules by hand afterwards.
- Retiring the ESLint 10 adapter becomes one release here, plus a bump and the removal of
  `peerDependencyRules` in each consumer.
- `andes-routes` formats with tabs and no semicolons: adopting the Prettier config reformats it.
- In this repository the preset is composed in the root `eslint.react.mjs`. A project importing the
  package itself would depend on it in the Nx graph.
