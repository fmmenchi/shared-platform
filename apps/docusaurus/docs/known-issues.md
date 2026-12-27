---
title: Known issues
sidebar_label: Known issues
sidebar_position: 4
---

# Known issues

A living list of known limitations, upstream incompatibilities, and the workarounds in place.
Each entry says what breaks, why, what we do about it today, and what unblocks it. Add an entry
whenever we hit something that a future contributor (or agent) would otherwise rediscover the hard
way.

## TypeScript 7 runs side by side with TypeScript 6

**Status:** workaround in place · **Since:** 2026-11 · **Tracking:** [nrwl/nx#36104](https://github.com/nrwl/nx/issues/36104)

TypeScript 7 is the native (Go) compiler, and 7.0 ships **no in-process programmatic API**:
`require('typescript')` on its own breaks Nx's plugin and inference layer (`tsModule.readConfigFile
is not a function`), along with every other tool that reads the API.

**What we do today.** Both are installed, as in
[Nx's TypeScript 7 guide](https://nx.dev/docs/kb/typescript-7):

```json
"@typescript/native": "npm:typescript@~7.1.2",
"typescript": "npm:@typescript/typescript6@~6.0.2"
```

| Runs on 7.1 (`tsc`)                        | Still runs on 6.0 (the API, or `tsc6`)                  |
| ------------------------------------------ | ------------------------------------------------------- |
| the inferred `typecheck` and `build` tasks | Nx graph inference, typescript-eslint, Vite and its dts |
|                                            | the `@nx/js:tsc` builds of the plugins                  |

- `nx.json` lists **both** packages in the `typecheck` `externalDependencies`: without
  `@typescript/native` there, a compiler bump would not invalidate the cache.
- An existing checkout can hold **`tsc` shims pointing at 6.0** under a package's
  `node_modules/.bin`, so that package silently type-checks on 6.0. They are left over from before
  the migration, and an **incremental** `pnpm install` can also create them: seen in the four plugin
  packages while upgrading Nx to 24.1. A clean install has none, so CI is unaffected. Check with
  `pnpm --dir packages/plugins/trivy exec tsc --version`; if it says 6, delete the `node_modules`
  folders and reinstall.

**What retires it.** TypeScript 7.1 (a new, different API) **and** Nx, typescript-eslint and Vite
adopting it. Then `typescript` goes back to a single dependency, via `nx migrate`.

## `@hookform/resolvers` is held at 7.0.26 — later versions reorder the errors

**Status:** held back · **Since:** 2026-12 · **Applies to:** the two apps that use a resolver

From 7.0.27 `toNestErrors` sorts the errors by the LENGTH of the field name before nesting them, so
that a parent never overwrites its children. `FormErrorSummary` lists errors in the order the
adapter hands them over, so a form with `email`, `password` and `tos` announces `tos` first.
`zod.test.tsx` in `apps/ui-ports-validation` fails on it.

The pin protects only this repository: an app that installs a newer resolver gets the new order.

**What retires it.** `FormErrorSummary` ordering its entries by where the fields sit in the form,
instead of trusting the order of an object's keys.

## Babel 8 presets are not adoptable yet (Nx pins `@babel/core@7`)

**Status:** blocked upstream · **Since:** 2026-07 · **Applies to:** `@babel/preset-react` (and other Babel 8 presets/plugins)

Bumping `@babel/preset-react` (or a peer Babel preset/plugin) to **8.x** breaks the Storybook build:

```
[BABEL] ./.storybook/preview.tsx: @babel/preset-react:
  Since v8 ... requires @babel/core@^8   (found @babel/core@7.x)
```

**Why.** `@nx/js@23.1.0` **hard-depends on `@babel/core@^7.23.2`**, and the whole `@nx/*` toolchain
(`@nx/react`, `@nx/storybook`, …) pulls that nested copy. Babel 8 presets declare a peer of
`@babel/core@^8`, so inside Nx's Babel-driven builds (Storybook, React) the Babel 8 preset meets Nx's
nested `@babel/core@7` and refuses to run.

> ⚠️ This fails **only in CI**, not the local gate: pnpm may resolve `@babel/core@8` locally while a
> clean install (CI) uses the `@babel/core@7` nested under `@nx/js`. **Trust CI, not the local gate,
> for Babel-preset bumps.** The root `@babel/core` itself is on 8 and harmless (Nx uses its own
> nested 7 for builds); it's the **presets** that need 8 everywhere.

**What we do today.** Babel presets/plugins stay on **7.x**; Dependabot **ignores `@babel/*` major
bumps** (`.github/dependabot.yml`). Forcing `@babel/core@8` into `@nx/js` via `pnpm.overrides` is
untested against Nx's declared range and could break the build — don't.

**What unblocks it.** Nx moving its Babel toolchain to 8, adopted via `nx migrate`.

## ESLint 10 runs `eslint-plugin-react` and `jsx-a11y` through an adapter

**Status:** workaround in place · **Since:** 2026-07, adopted 2026-11 · **Applies to:** `eslint` 10 ·
**Tracking:** [jsx-eslint/eslint-plugin-react#4022](https://github.com/jsx-eslint/eslint-plugin-react/pull/4022),
[jsx-eslint/eslint-plugin-jsx-a11y#1081](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/pull/1081)

ESLint 10 changed the rule-context API (it removed `context.getFilename()`, for one). No release of
`eslint-plugin-react` or `eslint-plugin-jsx-a11y` supports it, and loading them as they are breaks lint:

```
TypeError: Error while loading rule 'react/no-direct-mutation-state':
  contextOrFilename.getFilename is not a function
```

Nx's answer is to drop them: its eslint-v10 migration removes both packages, and
`@nx/eslint-plugin`'s `flat/react` stops applying their rules on 10 (and all but two `react-hooks`
rules). A design system cannot give up those a11y and React rules.

**What we do today.** [`@fmmenchi/eslint-config/react`](./adr/0037-shared-lint-and-format-configs.md)
wraps both plugins in `fixupPluginRules` from [`@eslint/compat`](https://github.com/eslint/rewrite),
which gives them the removed methods back, with the same rules Nx applies below 10, plus the React
Compiler rules. The root `eslint.react.mjs` composes it after Nx's `flat/react`, and every project
that renders JSX spreads that file **instead of** `nx.configs['flat/react']`; one that spreads the Nx
preset alone lints without these rules, silently.

- Measured when adopting: no rule enabled on ESLint 9 is missing on 10, and a fixture violating the
  32 `react/` and `jsx-a11y/` rules reports the same lines, rules and messages on 9.39.5 and 10.16.0.
- `pnpm-workspace.yaml` allows the unmet `eslint` peer for these two plugins only.
- `eslint-plugin-import` was replaced by its maintained fork, `eslint-plugin-import-x`.
- A later `nx migrate` may offer to remove the two plugins again: decline.

**What retires it.** Both plugins releasing with `^10` in their `eslint` peer (the PRs above): drop the
`fixupPluginRules` wrapper, `@eslint/compat` and the peer allowance, and use the Nx preset again if it
applies them on 10. Check with `npm view eslint-plugin-react peerDependencies.eslint`. Dependabot keeps
**ignoring `eslint` major bumps** (`.github/dependabot.yml`): they move with `nx migrate`.

## A stale Docusaurus cache reports false broken links

**Symptom.** `nx build @fmmenchi/docs` fails with `Docusaurus found broken links!` pointing at a
markdown file that **exists** on disk and whose page is generated in `build/`. Typically after a
document arrives through a `git merge` or a branch switch rather than being written in place.

**Cause.** Docusaurus keeps its own cache in `apps/docusaurus/.docusaurus`. Its file→route map is
built once; a document that appears afterwards is rendered, but relative `./file.md` links to it are
no longer resolvable, so they survive into the HTML as literal paths and fail the link check.
`--skip-nx-cache` does not help — it skips Nx's cache, not Docusaurus's.

**Fix.** `pnpm nx clear @fmmenchi/docs`, then rebuild.

**Do not "fix" the link.** Rewriting it to the route form (`./minimal-semantic-markup`) makes the
build pass and encodes a local cache artifact in the repo — CI builds from a clean checkout and never
sees the problem. If a link is genuinely broken, it fails after a clear too.

## `toHaveTextContent` is jest-dom's at runtime and vitest's in the types

**Symptom.** After vitest 5, `@fmmenchi/ui:typecheck` fails with
`TS2345: Argument of type 'RegExp' is not assignable to parameter of type 'string | number | undefined'`
on `expect(el).toHaveTextContent(/…/)`, while the same tests PASS.

**Cause.** Two matchers share the name. Browser mode ships its own jest-dom-compatible matchers, and
vitest 5 made its `toHaveTextContent` STRICT (exact text, no `RegExp`), moving partial and `RegExp`
checks to a new `toMatchTextContent`. The test setups still import `@testing-library/jest-dom/vitest`
(ADR-0002), which overwrites the built-in at runtime with jest-dom's PERMISSIVE one — substring and
`RegExp`. The types follow vitest's. Measured in the ui suite on vitest 5.1.1: with the import,
`toHaveTextContent('Payment')` passes on "Payment failed"; without it, it fails;
`toMatchTextContent` exists either way.

**Fix.** Partial and `RegExp` checks use `toMatchTextContent`, where runtime and types are the same
matcher. **`toHaveTextContent('…')` stays a SUBSTRING check at runtime**, whatever vitest's docs say —
it was one under vitest 4 too, so nothing regressed, but do not read a passing call as an exact match.

**What retires it.** Deciding which matcher set the suite runs on — dropping the jest-dom import for
vitest's built-ins (strict `toHaveTextContent`, every partial check moved to `toMatchTextContent`), or
keeping jest-dom deliberately. That is ADR-0002's call, not a dependency bump's.

## Baseline exceptions in flight (ADR-0010)

**Status:** living section · Newly-available features used as **graceful progressive enhancement**
([ADR-0010](./adr/0010-progressive-enhancement-beyond-widely.md)). Every entry is also marked
in-code by a justified `use-baseline` disable comment; when a feature goes Widely, code comment
**and** ledger entry are removed.

| Feature                                                                                       | Where                                                                                                                                                                                                                               | Degrades to                                                                                                                                                                                                                              | Widely ETA                                                                  |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `@starting-style`                                                                             | Tooltip, Popover and Dialog — ENTRY only. `transition-behavior: allow-discrete` was tried for the exit and removed: measured dead in Gecko and WebKit, and in Chromium the surface is parked off-screen before a frame of it paints | instant open, fully functional                                                                                                                                                                                                           | ~2027-02                                                                    |
| Invoker commands (`command` / `commandfor`)                                                   | `DialogTrigger`, `DialogClose` — the declarative open and close                                                                                                                                                                     | a click handler, feature-detected at click time; identical behaviour                                                                                                                                                                     | ~2027-05                                                                    |
| `::details-content` + `interpolate-size` (with `allow-discrete` riding the same `transition`) | Accordion — the panel's open/close animation (`accordion-item.module.css`, marked in place)                                                                                                                                         | The panel opens and closes instantly where any of the three is missing — the pre-animation behaviour, fully functional. `allow-discrete` here rides on `content-visibility`, not the overlay exit that was measured dead in Gecko/WebKit | ~2027+ — drop the row (and the in-place marker) when the set crosses Widely |
| `<details name>` (exclusive accordion)                                                        | Baseline **newly** (2024-09), widely ~2027-03                                                                                                                                                                                       | The attribute is inert where unsupported: an `exclusive` Accordion stays usable and stops being exclusive. A capability lost quietly, so it is stated in the component docs too.                                                         | Drop the row when it crosses Widely.                                        |
| `closedby="any"`                                                                              | `DialogContent` — dismiss on a backdrop click                                                                                                                                                                                       | `Escape` and the close button, which work everywhere; only the convenience is lost                                                                                                                                                       | ~2027-05                                                                    |
| Popover API (**maintainer waiver, 2026-07**)                                                  | approved for the upcoming Popover/Tooltip anchoring (no code usage yet)                                                                                                                                                             | NOT graceful — content inline or hidden; waived because Widely lands before any consumer ships                                                                                                                                           | ~2026-10                                                                    |
| `@property` typed token roles                                                                 | `tokens/styles/properties.css` — colours + radius registered for interpolation (ADR-0012)                                                                                                                                           | plain untyped custom properties; values hold, only interpolation (theme crossfade) is lost                                                                                                                                               | ~2027-01                                                                    |
| `Intl.Segmenter` (grapheme granularity)                                                       | Avatar — the initials fallback (`avatar.initials.ts`, marked in place)                                                                                                                                                              | iteration by CODE POINT: surrogate pairs stay whole (the failure the module exists to prevent), and only a ZWJ sequence or a combining mark may split — a rarer, milder wrong initial                                                    | ~2026-10 (Firefox 125, 2024-04)                                             |
| `content` alternative text (`content: '/' / ''`)                                              | Breadcrumb — the CSS-drawn separator (`breadcrumb-link.module.css`, marked in place)                                                                                                                                                | the plain `content: '/'` declaration before it: every engine draws the slash, older ones may also announce it — the trade every aria-hidden-separator library makes                                                                      | ~2027-01 (Firefox 128, 2024-07)                                             |

**Watchlist (degradable, no design need yet):** View Transitions.

## Dependabot may fail on the pinned pnpm 12

Dependabot's updater ships one pnpm 12 version. When `packageManager` pins another, it tries to download
it past its own proxy and every npm job fails
([dependabot-core#17187](https://github.com/dependabot/dependabot-core/issues/17187), open on
2026-12-27). Not seen here yet: we moved to 12.31.0 the same day. If the npm updates stop with
`Could not download the pnpm … binary`, this is why; the weekly audit does not depend on it. Retire this
note when the issue closes.
