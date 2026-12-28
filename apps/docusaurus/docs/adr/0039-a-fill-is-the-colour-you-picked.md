# ADR 0039 — A fill is the colour you picked, a state is a mark

- **Status:** accepted (2026-12-28)
- **Date:** 2026-12-28
- **Deciders:** Fabio Menchicchi

## Context and problem statement

In a light theme a brand's yellow becomes a brown button. `#ffd400` comes out as `#776100`,
turquoise `#40e0d0` as `#00736a`. The theme is legal and it is not the brand, and
[ADR-0033](./0033-theme-builder-gui.md) §2 could only promise to say so.

Four rules cause it, and removing one or two changes nothing:

1. **The text on a fill is always white** in the light theme.
2. **A fill is a rung of the ramp**, and the pale rungs are washes. With dark text allowed, the
   closest rung to that yellow is a beige, `#e8deba`.
3. **Hover may only darken** on a light page, which eats the contrast of dark text.
4. **`primary` has two jobs.** It is a button's fill, and it is also the checked box, the progress
   bar, the current tab, the selected day. The first carries its own label. The second is told from
   the page by its colour alone, so it owes 3:1 (WCAG 1.4.11), and a yellow on white has 1.4.

## Decision

1. **An action is painted with the fill, a state with the mark.** `primary`, `secondary` and `accent`
   each gain `-mark` and `-mark-foreground`: 84 roles become 90. A component that says _selected_,
   _on_, _current_ or _how far_ uses the mark. `Button`, `Badge` and `Tag` use the fill.
2. **The 3:1 pairs move from `primary` to `primary-mark`**, and the other two marks gain the pairs for
   the surfaces they are painted on, which nothing declares today. A mark and its foreground owe
   4.5:1, like any text.
3. **A fill may be the base itself**, not only a rung.
4. **The text on a fill is white where white is legible, and the page's dark ink where it is not.**
5. **States move away from the text**: darker under white text, lighter under dark. A fill too close
   to white to get lighter goes darker. The validator asks that hover and active are distinct and move
   the same way, instead of asking for a direction.
6. **No floor is lowered.** 4.5:1 for text, 3:1 for marks and the focus ring, and APCA stay as they are.
7. **Every theme we have is updated, with no fallback.** A theme without the new roles is refused like
   any incomplete one.

The reference theme keeps its look: its marks point where `primary`, `secondary` and `accent` point now.

## What was measured

On 360 colours, 36 at each of ten lightnesses, changing only `primary` in the light theme and
checking the fill, its two states and its text:

| lightness of the pick | distance today (OKLab) | distance with this | exact colours  |
| --------------------- | ---------------------- | ------------------ | -------------- |
| 0.35–0.55             | 0.00–0.07              | 0                  | all            |
| 0.60–0.65             | 0.08–0.14              | 0.03               | 3 of 72        |
| 0.70–0.92             | 0.19–0.42              | 0                  | all, dark text |

In the middle band neither ink is legible on the exact colour and its states, so the fill moves a
little and the generator says so, as it does now.

**Not measured:** whole themes, `secondary` and `accent`, and the components on a page. That is the
first thing the work has to do.

## Alternatives considered

- **Only let the text go dark.** No colour improves: the 3:1 pairs still refuse the fill.
- **Drop the 3:1 pairs.** A checked box nobody can see.
- **One mark for all three families.** The current page is `accent` and a pressed toggle is
  `secondary`; one mark would repaint them in the reference theme.
- **A border around light fills.** Worth trying if a yellow button looks lost on white, but it is a
  look and not a requirement: the label is what identifies a button.
- **Leave it.** A yellow, lime or turquoise brand cannot use its own colour.

## Consequences

- **Coral gets dark text.** `#ff5a5f` with white is 3.1:1. Brands often ship that pair anyway, and
  here they will not get it.
- **A light fill does not stand out from the page by contrast**, only by hue. Its label and its focus
  ring still do.
- **A yellow brand shows two yellows**: the bright one on buttons, a dark one on marks.
- **The status colours stay as they are.** `warning` is also text on the page, so it owes 4.5:1 there.
- The dark theme already puts dark text on light fills. It gains the roles and nothing else.
- Applications that write their own theme have six roles to add.

## Order of work

1. **Contract, tokens and components**: the six roles, the pairs, the state rule, the components that
   paint a state, our own themes. Nothing changes on screen, and that is the check.
2. **Engine**: the exact fill, the ink and the states chosen from it.
3. **Generator and wizard**, then every story under a yellow, a coral and a navy theme.
