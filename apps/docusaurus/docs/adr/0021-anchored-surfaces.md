# ADR 0021 — Surfaces: what floats above the page, and what sits beside it

- **Status:** accepted (2026-08-01), consolidated 2026-12-28
- **Includes:** 0034 (side panel)
- **Deciders:** Fabio Menchicchi

## Context

Tooltip, popover, menu and combobox put content where the normal flow cannot reach. A side panel does the
opposite: it stays in the page. Each raises the same questions, and answering them per component would
give different answers.

## Decision

### 1. The layer is the platform's: the Popover API, no portals

An element with `popover` goes to the **top layer**, out of every `overflow` and `z-index`, without moving
in the DOM. Reading order, tab order and `aria-*` stay as written. A portal has to repair each by hand,
and renders under an open `<dialog>`.

Where the interaction is a click, `popovertarget` does it with no script. A tooltip opens on hover and
focus, so it calls `showPopover()`, feature-detected. **Its visibility must not depend on that call**:
without the API it still appears, and can only be clipped.

### 2. The geometry is imported: `@floating-ui/dom`, and only that

CSS anchor positioning cannot slide a surface continuously to keep it in view, anchor to a cursor or
follow a mobile keyboard. The library computes coordinates and nothing else.

`@floating-ui/react` is not taken: it is the behaviour layer
[ADR-0002](./0002-ui-library-foundations-decision.md) refused. Positioning is internal, so when anchor
positioning is enough the library goes and no API changes.

### 3. Tooltip and Popover are two components

|               | Tooltip                                   | Popover                             |
| ------------- | ----------------------------------------- | ----------------------------------- |
| opens on      | hover and keyboard focus                  | an explicit action                  |
| on touch      | does not exist                            | works normally                      |
| focus         | never receives it                         | may, and returns it on close        |
| content       | a string, nothing interactive             | anything                            |
| ARIA          | `role="tooltip"` and `aria-describedby`   | `aria-expanded` and `aria-controls` |
| `Esc`         | dismisses without moving focus            | closes and returns focus            |
| popover state | `manual`: it must not close anything else | `auto`: light dismiss               |

### 4. A side panel is not a drawer

**Is the content beside it still usable?**

| The page keeps working while it is open | Component                          |
| --------------------------------------- | ---------------------------------- |
| yes                                     | `SidePanel`, in the layout         |
| no                                      | `Dialog` with `DialogContent side` |

They look the same and share almost nothing else: inertness, backdrop, scroll lock, focus and reflow all
differ. So it is not `modal={false}` on `Dialog`.

- It is a named `<aside>`, outside the top layer, with no parts.
- It is always focusable, because a scrolling region with nothing focusable cannot be scrolled from a
  keyboard.
- Whether it is open is the app's state, in the URL where possible. So is what to do on a narrow screen.

## Consequences

- `z-index` is no longer a lever: nothing an app declares covers the top layer. A hand-made modal has to
  use it too.
- **`popover="auto"` closes other `auto` popovers that are not its ancestors.** A menu inside a popover
  must be its descendant.
- Resizing a panel is left open. It is geometry and would not change the boundary.
