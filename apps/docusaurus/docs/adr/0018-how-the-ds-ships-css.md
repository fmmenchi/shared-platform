# ADR 0018 — How the design system ships CSS

- **Status:** accepted (2026-07-30), consolidated 2026-12-28
- **Includes:** 0009 (motion), 0011 (cascade layer), 0012 (`@property`), 0022 (no reset), 0023 (one
  stylesheet)
- **Deciders:** Fabio Menchicchi

## Context

The CSS arrives precompiled, in an app that runs no Tailwind and may or may not have a reset. The
consumer cannot reach inside a component: they can reassign tokens, or write CSS that beats ours.

## Decision

### 1. One stylesheet, `@fmmenchi/ui/style.css`

A component that renders another needs its CSS, and nothing in `<DialogTrigger>` says so. Half the
entries (16 of 32 when this was measured) had a per-component stylesheet that could not keep its promise.
The JavaScript subpaths stay: that granularity is real.

The whole sheet was 12.1 kB gzipped in August 2026. If it becomes heavy, the answer is entries that carry
the CSS of what they render, not one file per folder.

### 2. Every component rule is in `@layer fmmenchi`; tokens are not

An unlayered rule beats a layered one at any specificity, so **a consumer overrides us with a plain
rule**. An app with its own layers orders ours once: `@layer fmmenchi, app;`. `@keyframes` stay outside.
Tokens are unlayered, so every layer can resolve them and anyone can reassign them.

### 3. No reset is shipped, and no component depends on one

A consumer who imports only our CSS gets components that render correctly.

- **A component normalises itself, on its own class.** `control-base` carries `box-sizing` and
  `font-family: inherit`, inlined with `@apply`. What is true of one element stays with that element.
- **Storybook and the tests load what a consumer loads**: `vars.css`, never `tailwind.css`. They used to
  pull in Preflight, and this whole class of defect was invisible here.
- **`baseline.css` is optional.** It is neutral, keeps headings and list markers, and sits in
  `@layer fmmenchi.base`, below the components.

The reset cannot be shipped as a guarantee: inside our layer the consumer's own reset beats it, outside
it beats our components.

One gap remains: an unlayered `fieldset {}` in the consumer's reset beats ours, so it must be imported
before our sheet. `fieldset.mdx` says so.

### 4. Colour and radius roles are typed with `@property`

A theme change can then crossfade instead of snapping. Only what has a payoff is registered.

- The `initial-value` of a colour is a placeholder, never the real value, so nothing is stated twice.
- That of a radius is in absolute `px`, because `rem` is rejected there.
- It degrades to untyped properties under [ADR-0017](./0017-browser-platform-target.md).

### 5. Motion is CSS on the tokens, with no runtime

- Transitions and keyframes take duration and easing from tokens. Lint refuses raw values.
- `animateExit` uses `element.animate()` for a surface that is gone before CSS can move it. It retires
  when the platform can do it.
- No motion library. An app may use one; we never impose it.
- Under reduced motion, movement is disabled and opacity fades stay.

## Consequences

- Overriding a component is a plain rule, with no specificity war and no `!important`.
- Importing our CSS never restyles the consumer's page.
- A new control must apply `control-base`. Forgetting it now shows in Storybook, though nothing makes it
  impossible.
- A malformed token falls back to the placeholder instead of failing loudly. Consumers run
  `validateTheme()` in their own CI.
