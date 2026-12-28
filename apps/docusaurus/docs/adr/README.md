# Architecture Decision Records

The decisions this platform stands on, one file per subject: `NNNN-<kebab-title>.md`.

- **Look here before making a foundational choice**, and never contradict what is in force without saying
  so here.
- **One subject, one ADR, revised in place.** A decision that changes or refines a subject below edits its
  file, with the date in the status. A new file is for a new subject. Git keeps every earlier text.
- **Statuses:** `proposed` → `accepted` | `rejected`. A built decision is `accepted`.
- **A number is never reused**: commits, changelogs and published packages cite it. The table at the end
  says where the old ones went.
- **Keep it short:** the context, the decision, what was rejected and why, what it costs. How the thing is
  used belongs in its package's docs.

## In force

| ADR                                                   | Subject                                                                 |
| ----------------------------------------------------- | ----------------------------------------------------------------------- |
| [0002](./0002-ui-library-foundations-decision.md)     | UI foundations: native-first, minimal markup, provider, testing         |
| [0008](./0008-cross-app-framework-agnostic-layers.md) | What earns a place as a shared layer, and where it lives                |
| [0013](./0013-form-controls-contract.md)              | Controls: what they own, and where one ends and the next begins         |
| [0017](./0017-browser-platform-target.md)             | Browser target: Baseline Widely, Newly as enhancement                   |
| [0018](./0018-how-the-ds-ships-css.md)                | How the design system ships CSS: one sheet, one layer, no reset, motion |
| [0019](./0019-ui-package-organisation.md)             | How the UI package is organised: folders, categories, docs              |
| [0021](./0021-anchored-surfaces.md)                   | Surfaces: tooltip, popover, menu, side panel                            |
| [0027](./0027-dates-and-calendar.md)                  | Dates and times: our fields, and the Calendar                           |
| [0028](./0028-combobox.md)                            | Combobox, the first control we draw ourselves                           |
| [0029](./0029-infer-facts-generate-policy.md)         | Tooling: plugins, scans, releases, announcements, shared configs        |
| [0032](./0032-tokens-gain-a-primitive-layer.md)       | Tokens have a primitive layer, derived with relative colour             |
| [0033](./0033-theme-builder-gui.md)                   | The theme generator                                                     |

## Where the old numbers went

Folded in on 2026-12-28. The original of any of them is in git:
`git show fe6b1f4c:apps/docusaurus/docs/adr/<file>`, or `d89d7b1f` for 0039.

| Old                          | Now in                                                |
| ---------------------------- | ----------------------------------------------------- |
| 0001, 0006, 0016             | [0002](./0002-ui-library-foundations-decision.md)     |
| 0004, 0005, 0020, 0026, 0036 | [0008](./0008-cross-app-framework-agnostic-layers.md) |
| 0024, 0025, 0035             | [0013](./0013-form-controls-contract.md)              |
| 0003, 0010                   | [0017](./0017-browser-platform-target.md)             |
| 0009, 0011, 0012, 0022, 0023 | [0018](./0018-how-the-ds-ships-css.md)                |
| 0014, 0015                   | [0019](./0019-ui-package-organisation.md)             |
| 0034                         | [0021](./0021-anchored-surfaces.md)                   |
| 0007, 0030, 0031, 0037, 0038 | [0029](./0029-infer-facts-generate-policy.md)         |
| 0039                         | [0033](./0033-theme-builder-gui.md)                   |
