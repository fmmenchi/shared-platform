# ADR 0013 — Controls: what they own, and where one ends and the next begins

- **Status:** accepted (2026-07-28), consolidated 2026-12-28
- **Includes:** 0024 (Toggle, Switch, Checkbox), 0025 (SegmentedControl), 0035 (Tag)
- **Deciders:** Fabio Menchicchi

## Context

Consumers use different validation libraries, and render on a server or only in the browser. Several
controls also look alike and mean different things. The person who picks the wrong one does not notice: a
screen reader or a form submission does, in production.

## Decision

### 1. A form control is transparent, native and uncontrolled first

**It owns no validation and no form state.** The consumer's library drives it.

| We own                                                      | The consumer owns                          |
| ----------------------------------------------------------- | ------------------------------------------ |
| the look, from the `input-*` roles                          | validation rules                           |
| label, `aria-describedby`, `aria-invalid`, ids from `useId` | form state                                 |
| **showing** state: `invalid` is a prop                      | **deciding** what is valid                 |
| forwarding the ref and every other prop                     | submission and what happens after an error |

It works with every library because it integrates with none: it never takes over `value` or `onChange`.

**Two exceptions to transparency, both on `Input`:** it refuses `type="date"` and `type="time"`, which
are wrong on the page rather than redundant, and have replacements
([ADR-0027](./0027-dates-and-calendar.md)). `Combobox` is the one control that is not native
([ADR-0028](./0028-combobox.md)).

### 2. Toggle, Switch, Checkbox: ask what the user intends

| You are asking                                | Component  | Announced as      | Form value |
| --------------------------------------------- | ---------- | ----------------- | ---------- |
| apply this to **what is selected right now**  | `Toggle`   | button, pressed   | no         |
| **this setting** is on, from now on           | `Switch`   | switch, on        | yes        |
| include this in **what I am about to submit** | `Checkbox` | checkbox, checked | yes        |

Shape, size and position do not enter into it.

- `Toggle` composes `Button`, writes `aria-pressed` and never submits. Its test asserts that it is a
  button and not a checkbox or a switch.
- `Switch` is `<input type="checkbox" role="switch">`, so it keeps `name` and `form.reset()`. **A switch
  that needs a Save button is the wrong component.**

**Where the state lives:** the DOM holds it for controls the browser paints, React for those we draw. So
`Checkbox` and `Switch` leave it to the DOM, and `Toggle` uses `useControlled`.

### 3. One of many, drawn as buttons, is a radio group

| You are asking                                       | Component            |
| ---------------------------------------------------- | -------------------- |
| exactly one of these: alignment, a range, a view     | `SegmentedControl`   |
| any of these, independently: bold, italic, underline | `Toolbar` + `Toggle` |
| one of these, as a list rather than a row of buttons | `Fieldset` + `Radio` |

A row of toggles with one pressed never says that the buttons are alternatives, or how many there are. So
each segment is a native radio, hidden from sight only, with the button drawn on its `<label>`. Arrows,
the single tab stop, "2 of 3" and the form value come from the browser.

- The group owns `name`, `checked` and `defaultChecked`; an item owns nothing. `name` is required,
  because without it the field submits nothing.
- It is not called `ToggleGroup`, because it contains no toggle.
- Many-of-many gets no component: `Toolbar` with `Toggle` already is it.

### 4. A tag is a value you can take back

"Chip" names a shape and gathers four things. Three exist here: `Button`, `Toggle`, `SegmentedControl`.
The missing one is a value the reader put there and can remove, and that is `Tag`.

- `onRemove` is required. Without it a tag is a `Badge`.
- `TagList` is a `<ul>`, and **it recovers the focus a removal destroys**: to the tag that took its
  place, or to the list when none is left. It watches the DOM rather than its own render, because the
  state may live below it. It moves focus only if the reader was on the control they pressed and has not
  gone elsewhere since.
- Every remove button is a tab stop. A set of hundreds would need another decision.
- No variants: in a `Badge` the colour is the meaning, in a tag it is not.

## Consequences

- Validation, form orchestration and submission are out of scope by design.
- A masked field can hold text that names nothing and post an empty string. That is the app's to catch.
- Styling a segment is limited to what a `<label>` can draw around a hidden input.
