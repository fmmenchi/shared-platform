# Component docs (agent)

Colocated `<name>.mdx`, standard format — fixed order, omit N/A:
`<Meta of>` → `# Name` + intent → `## Anatomy` (composite) → `## Props` (`<Controls of>`) →
`## Usage` (`### State` + when-to-use + `<Canvas of>`) → `## Accessibility` → `## Guidelines` (opt)
→ `## i18n` (if internal copy).

Every shown state is a real story (`<Canvas of>`, never ad-hoc JSX).

- **Intent = TWO sentences max**: (1) what the user does with it, in usage terms; (2) one-clause
  a11y/theming guarantee. NO capability list (that's Props/Usage) and NO implementation philosophy
  (→ styling guide/ADR). Same voice in the component's JSDoc.
- **Props table: EVERY own prop must appear.** Storybook reads types, defaults and JSDoc by itself
  since 11, polymorphic and generic signatures included; an `argTypes` entry overrides what it read,
  so write one to say it better or to pick the control, not to repeat it.
- A claimed a11y behavior (e.g. icon-only needs aria-label) must have the story that demonstrates
  it.

**Machine-enforced** by `src/test/component-docs.test.ts`: every component MUST have its colocated
`.mdx`, and the required sections (`<Meta of>` → `#` intent → `## Props`+`<Controls>` →
`## Usage`+`<Canvas>` → `## Accessibility`) must appear in order — missing doc or wrong order
fails the gate.

Spec + skeleton (human): Storybook → **Guidelines/Component docs**; `button.mdx` = reference.
