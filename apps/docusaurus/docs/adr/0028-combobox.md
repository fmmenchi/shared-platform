# ADR 0028 — Combobox: the first control we draw ourselves, and what that costs

- **Status:** accepted; built, and consolidated 2026-12-28
- **Date:** 2026-08-15
- **Deciders:** Fabio Menchicchi

## Context

`Select` refused four needs by sending people to a combobox that did not exist: many options, several
values, search, rich rows. No native element does all of that.

- `appearance: base-select` lets us paint a `<select>`'s list. It adds no search, no free text, no tags.
- `<input list>` with `<datalist>` is the right answer for one plain string out of many. Its list cannot
  be styled and holds only strings.

## Decision

This is the one exception to [ADR-0013](./0013-form-controls-contract.md): a control that is not a native
element.

### 1. What stays with `Select`

| The need                                              | The answer               |
| ----------------------------------------------------- | ------------------------ |
| one of a few plain options                            | `Select`                 |
| several of a few                                      | `Fieldset` of `Checkbox` |
| search, several of many, rich rows, a value to create | `Combobox`               |

### 2. The data is the consumer's

The component filters, groups, highlights and reports. It never fetches, sorts or caches. **Filtering can
be turned off**: when a server has searched, filtering again drops rows only the server understood.

### 3. Controlled and uncontrolled, on every axis

Selection, query and open state. An outside write reaches the carrier in three ways: from the component,
from a library assigning to it, and from `form.reset()`. All three have to be followed, with the code
`DateInput` already uses.

### 4. A hidden carrier takes part in the form

The visible field holds the query, so carriers with the field's `name` hold the keys, one per choice.
**This is the first control that does not work without JavaScript.**

### 5. Single and multiple

Several choices are an ordered list of keys, shown as tags. The table's `Selection` type is not reused:
"all except these" means nothing here.

### 6. Creating is a row in the list; free text is off by default

One keyboard path and one announcement. With free text off, the field submits only keys from the list. The
other default fails silently, by posting a typo as if it were a record. There is no inline completion.

### 7. The box is shared with `Input` and `Select`

It lives in `styles/utilities.css`, because a third copy would drift.

### 8. Under a finger it is centred

It is the same surface as [ADR-0021](./0021-anchored-surfaces.md), moved by CSS under
`(pointer: coarse)`.

### 9. Accessibility

Focus never leaves the input, and the active row is pointed at with `aria-activedescendant`. The number of
results is announced. Tags can be removed from the keyboard.

### 10. Virtualisation is the consumer's

We ship no engine. We keep `aria-setsize` and `aria-posinset`, so a partial list still tells the truth.

### 11. Groups are a stage of the pipeline

A group heading is not an option, and is not counted.

### 12. Form bindings

`Combobox` and `FormCombobox` bind to the port, never to a library.

Several values under one name needed a new port shape. Measured on five bindings: those that read the
document were already right, while those that keep a store never learn that a carrier left. So
`BoundOptionField` has `setValues(values)`: the field states its whole value.

## Not done

- **`multiple` together with `onCreate` is not proven** against a form library.
- Option groups.
- Loading, empty and error states, until a consumer asks.

## Consequences

- The keyboard, the announcements and the mobile shape are ours to keep right.
- On a phone it is not the system picker, and never will be.
