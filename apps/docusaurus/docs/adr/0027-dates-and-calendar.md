# ADR 0027 — Dates and times: fields of ours, and a Calendar for what they cannot do

- **Status:** accepted; built, and consolidated 2026-12-28
- **Date:** 2026-08-12
- **Deciders:** Fabio Menchicchi

## Context: what the native controls cannot do

`<input type="date">` can be styled, stores ISO and works in a form. Measured in Chromium, it has three
limits:

1. **No per-date rules.** `min` and `max` are an interval. "Not on Tuesdays" cannot be said.
2. **The popup belongs to the engine** and cannot be themed.
3. **It does not follow the locale the page declares.** Its segment order comes from the operating
   system, and `lang` changes nothing. The page shows `12/08/2026` in a cell and the other order in the
   field beside it, and no test goes red.

`type="time"` has the third limit too: it draws `14:30` under `en-US`, where `Intl` writes `02:30 PM`.

## Decision

### 1. `DateInput` and `TimeInput` are one masked text field each

They show the value the way the declared locale writes it and store ISO: `YYYY-MM-DD`, `HH:mm`,
`HH:mm:ss`.

- Order, separator and numerals come from `formatToParts()`, read from the provider's locale.
- **The mask refuses what cannot be a date or a time.** A refused digit starts the next part. An
  impossible whole, such as 30 February, can be typed and is not stored.
- **A carrier beside the field holds the ISO value** under the field's `name`. It is a text input hidden
  with CSS, not `type="hidden"`, which `form.reset()` does not restore. It stays focusable so an error
  summary can reach the field, and passes the focus on.
- `ref` is the visible field, `carrierRef` is the binding's.
- To change the language of one field, nest a `UiProvider`. There is no `locale` prop: it could not carry
  direction, and it would let a field disagree with the cell beside it.
- Gregorian only, with four-digit years. The field warns in development when the locale uses another
  calendar.
- Constraint validation stays on the visible field. A field that looks filled and posts nothing is the
  app's to catch ([ADR-0013](./0013-form-controls-contract.md)). A version that refused the submit was
  built and withdrawn.

**For time:** the hour cycle comes from the locale and a prop can override it. AM and PM are read from
`Intl`, matched by prefix, and never assumed: until one is chosen the field has no value. Seconds are
asked for with `precision`, not `step`. `min`, `max` and `step` do not stop typing; the consumer's schema
does.

### 2. `Input` refuses `type="date"` and `type="time"`

A component may ship with a stated trade. It may not ship one that is right while an external fact holds
and silently wrong after. So `Input` has an explicit list of accepted types and a warning in development.

A type is refused only when it is wrong on the page **and** there is a replacement. `month`, `week` and
`datetime-local` have the same limit and no replacement, so they stay.

### 3. `Calendar` exists for per-date rules

`isDateDisabled` is the reason it exists. It ships on its own, and inside a popover it **sets a field, it
does not replace it**.

- It works on a civil date, `{ year, month, day }`: no time, no zone, no `Date` in the arithmetic.
  Temporal would be a convenience.
- Its focus is a date, not a cell, so it survives the grid being redrawn.
- `firstDayOfWeek` is a prop, with a detected default.
- **It also selects a range**: `{ start, end }`, either of which may be missing. There is no second grid,
  because the keyboard contract is the expensive part. A click before the start **rewinds**: it becomes
  the new start. The calendar announces which end is being chosen.

### 4. `DatePicker` and `DateRangePicker` are components, not recipes

Putting field, calendar and popover together takes five steps, and each fails silently when missed:

1. write the field with `writeDateInput`, never by assigning its value;
2. pass `onDateChange` back, or a typed date never reaches the grid;
3. move the month together with the value;
4. do not nest a `Button` in `PopoverTrigger`;
5. in a form, write through the library, because the carrier belongs to the binding.

The people who wrote the parts got three wrong. The parts stay exported for other shapes.

A range is **two values with two names**, and posts two entries. The form port needs nothing new: two
fields are two calls.

### 5. One copy of the machinery

`segments.ts` holds the mask and `use-carrier-field.ts` the carrier, for dates and times alike. A second
copy is not allowed: two components that must agree drift as soon as one is edited alone.

## What is not built

- A clock or slot picker. Available times are the consumer's data, shown as a `Select` or a list.
- Minimum nights, blackout ranges, two months side by side.
- Other calendar systems. That would need a new ADR.

## Known gaps

**Whether a range may cross a refused day is not decided.** The calendar allows it, and does not paint that
day as chosen.

**Typing into the middle of a full value** goes through the mask as one stream of digits. `0` typed beside
the leading zero of `08/12/2026` empties the rest. Nothing wrong is stored. Deletions already act on the
part they happen in; insertions need the same, and that is a design rather than a patch.

## What would change this

A way for the page to tell the native field its locale. There is no proposal for it.
