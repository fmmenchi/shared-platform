# ADR 0019 — How the UI package is organised

- **Status:** accepted (2026-07-30), consolidated 2026-12-28
- **Includes:** 0014 (one folder per component), 0015 (Storybook taxonomy)
- **Deciders:** Fabio Menchicchi

## Context

`Field` arrived with three parts, a context and a hook, some of them shared with `Fieldset`. Who owns a
part used by two families? Five layouts were tried, and each broke something real.

## Decision

### 1. One flat folder per component, and a part is a component

`field/`, `field-label/`, `field-description/`, `fieldset/`, all siblings, each with its own component,
types, CSS module, test and barrel.

- No file reaches into another folder's stylesheet.
- Importing a sibling's `*.context.js` is normal: it is how a control becomes field-aware.
- A part ships no `.mdx`.

`FieldDescription` then belongs to neither family, and the ownership question disappears. MUI does the
same.

**No folder per family.** The shared prefix already groups the names. A folder would add a decision for
every new component, a level to every path, and often a false claim about the parent.

### 2. Categories live in the Storybook title, never in the tree

`Components/Inputs/Field`, `Components/Feedback/Alert`. Recategorising changes one string. `Button` has
its own category, because it is not only a form control. No empty categories.

### 3. Documentation has three levels

1. **Category**: navigation only.
2. **Family page**: the container, with a props table per part.
3. **Concept page**, under `Guidelines/`: what spans several families, such as form field wiring.

## Consequences

- `components/` is a long list. That is the accepted cost, and naming is what mitigates it.
- **No glob may be pinned to a depth**: it stops matching when the tree moves, and stays green while
  checking nothing.
- One build entry and one `exports` subpath per component.
- The generator makes a component, not a family. A part is another run of it.
