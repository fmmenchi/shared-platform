# ADR 0002 — UI library foundations: native-first, minimal markup, precompiled CSS

- **Status:** accepted (2026-07-30), consolidated 2026-12-28
- **Includes:** 0001 (scouting), 0006 (ports absorbed), 0016 (minimal markup)
- **Deciders:** Fabio Menchicchi

## Context

One published design system, used by applications whose framework, router, i18n engine and styling
tools we do not control. It has to render on a server, release on its own, and be accessible without
every consumer re-deriving how.

The planned spikes were never run. The library was built instead, and each component answered a piece of
the question.

## Decision

### 1. Behaviour: no library. Native-first

No React Aria, no Radix primitives. A component is built on the right native element, with the ARIA the
platform does not provide.

- The native element is often the more accessible one: `<fieldset>` and `<legend>` rather than
  `role="group"`, which VoiceOver on iOS effectively ignores.
- What we needed from a behaviour library was context wiring, and that is a hook (`useFieldControl`,
  `useField`).

**When a library becomes justified:** when something is hard **and** the platform offers nothing. That
is asked per component, and adopting a library for one widget is smaller than adopting one for the
library.

### 2. Styling: CSS Modules written with Tailwind, variants with `cva`, precompiled

A published package cannot assume its consumer runs Tailwind, so we compile and ship plain CSS.
Rejected: shipping source for the consumer to compile, which fails silently when a bundler skips
`node_modules`, and a sheet of raw utilities, which collides with the app's. How the CSS behaves once it
arrives is [ADR-0018](./0018-how-the-ds-ships-css.md).

### 3. Theming: semantic roles as custom properties

`--fm-color-*`, `--fm-space-*` and the rest live in an unlayered `:root`; presets apply with
`[data-theme]`. Components use only roles, and `lint-css` enforces it. A consumer themes by reassigning
roles.

### 4. Provider: one thin `UiProvider` carrying the app's adapters

It holds no state and no app copy.

| Concern                               | Owner                                                      |
| ------------------------------------- | ---------------------------------------------------------- |
| active locale, and switching it       | the app; the provider throws when it is missing            |
| labels of our own ("Close")           | us, in catalogs keyed by locale; `messages` overrides them |
| the app's own text                    | the app, as props and children                             |
| direction                             | derived from the locale, never injected beside it          |
| router link, navigation, icons, forms | the app, as optional adapters                              |

### 5. Packages: `@fmmenchi/tokens` and `@fmmenchi/ui`

The adapter contracts are types exported by `ui`. They had a package of their own, `ui-ports`, with one
importer, and `import type` is erased at build: the boundary bought nothing.

### 6. Testing: browser mode, and one event engine

Vitest runs in a real Chromium. Testing Library keeps `render`, the queries and the matchers.
`@testing-library/user-event` is not used: it simulates what a browser would do, and here a browser is
running. `userEvent` from `vitest/browser` produces trusted events.

A synthesised event is invisible to everything the platform decides for itself: `:focus-visible`,
`<dialog>` dismissal, `<label>` forwarding. Measured: a synthetic `pointerenter` reported a tooltip as
hoverable that a real mouse could not reach.

### 7. Markup: an element must earn its place

**An element is justified by something it does that the alternative cannot, never by a tidier API.**

- **It earns it** when it owns layout its siblings need, or chrome the semantic element cannot carry.
  `InputGroup` owns a border because an `<input>` renders no children.
- **It does not** when its job is a few declarations. Those go on the element already there.
- **A context provider needs no DOM node.** A part is not automatically an element.
- **The semantic element comes first**: `<p>` before `<div>`, `<label>` and `<legend>` before a span.

The evidence: two reviews of `InputGroup` returned about twenty findings, and eleven existed only because
of a slot `<span>` and its click handler. Deleting both resolved all eleven. When a review returns a long
list, ask first which part of the design is producing it.

## Consequences

- No runtime dependency for behaviour, and the accessibility floor is the platform's.
- We own the ARIA, the focus and the edge cases. What pays for it is a survey of sources before writing
  and an adversarial review before merging.
- The consumer pays for extra markup, not us, which is why the rule is written down.
