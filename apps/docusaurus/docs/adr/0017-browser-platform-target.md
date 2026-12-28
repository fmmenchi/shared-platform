# ADR 0017 — Browser target: Baseline Widely, with Newly as graceful enhancement

- **Status:** accepted (2026-07-30), consolidated 2026-12-28
- **Includes:** 0003 (Baseline), 0010 (progressive enhancement)
- **Deciders:** Fabio Menchicchi

## Context

We publish browser code to repositories we do not control. Deciding which features are safe from memory
failed: `Intl.Locale.prototype.getTextInfo` looked standard, Firefox did not have it, and Arabic would
have been laid out left to right.

## Decision

### 1. The default is Baseline Widely available

Supported in Chrome, Edge, Firefox and Safari for at least 30 months. Three tools enforce it:

| Layer                | Tool                           | Scope                                     |
| -------------------- | ------------------------------ | ----------------------------------------- |
| build target         | `browserslist-config-baseline` | what the compiler emits                   |
| JavaScript, Web APIs | `eslint-plugin-baseline-js`    | `src` of each `scope:client` package      |
| plain CSS            | `@eslint/css`, `use-baseline`  | hand-written stylesheets: tokens, presets |

When a feature crosses the line, adopting it is encouraged.

### 2. Newly is allowed only as an enhancement

All three must hold:

1. **without it everything still works**, and only polish is lost;
2. **the use is marked in the code**, with a lint disable carrying the reason and the expected date, and
   an `@supports` guard where the declaration would be invalid;
3. **it is in the [ledger](../known-issues.md)**. When the feature reaches Widely, the comment and the
   entry are both removed.

**Not degradable means not yet**, unless the maintainer grants a waiver, recorded in the ledger. Two so
far: the Popover API and relative colour ([ADR-0032](./0032-tokens-gain-a-primitive-layer.md)). In both,
Widely was expected before a consumer could realistically ship.

## Consequences

- One target that updates itself, and exceptions that can be searched for and expire.
- **The linter is not exhaustive.** It misses `getTextInfo`, the case that started this. Review still
  matters.
- CSS written with `@apply` cannot be linted at the source, so component CSS relies on the build target.
- A new client package has to opt in.

## Revisit

| When          | What                                                                                |
| ------------- | ----------------------------------------------------------------------------------- |
| ~January 2027 | `@property` and relative colour reach Widely: drop the marks, the entry, the waiver |
| every January | is Widely still the right floor, and what crossed it                                |
