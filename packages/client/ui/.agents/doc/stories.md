# Stories (agent)

Colocated `<name>.stories.tsx`, one per component with a docs page. The generator writes the
skeleton (`pnpm nx g @fmmenchi/nx-ui:component <name>`); a part shown inside its container
(`CardTitle`, `FieldLabel`) has no stories of its own and is listed in the container's
`subcomponents`, which is what gives it a props tab.

## Which ones

**One story per state a consumer can meet**: each variant and size, disabled, loading, invalid,
empty, and the long or RTL content that breaks a layout. Realistic props, never `foo`. Above each,
a JSDoc line saying WHEN to use it — it is the text under the canvas. A claimed a11y behaviour gets
the story that demonstrates it.

Not a story: a combination nobody would ship, or a second one that shows the same thing.

## How

CSF 4 — the file starts from the preview, so args are checked against the component:

```tsx
import preview from '../../../.storybook/preview';
import { Badge } from './badge.component.js';

const meta = preview.meta({
  title: 'Components/Data display/Badge',
  component: Badge,
  args: { children: 'New' },
});

export const Destructive = meta.story({ args: { variant: 'destructive' } });
```

- **`title` is required**, `Components/<Group>/<Name>`, with the group `docs/roadmap.md` files the
  component under. `src/test/roadmap.test.ts` fails when the two disagree.
- **No `Meta`, `StoryObj` or default export**: they are CSF 3.
- **A generic component names its item type**: `component: Table<Person>`. Without it the rows are
  `unknown`.
- **A required `children` that every story renders itself** is `args: { children: null }` on the
  meta, with a comment saying so.

## No interactions here

No `play`, nothing from `storybook/test`. Its `userEvent` is Testing Library's, whose events are
synthetic, and this package tests on real ones only — see [testing](./testing.md). What a click
does belongs in `<name>.test.tsx`; a story proves that the state renders and passes axe.

## Check them

From `packages/client/ui`, with no Storybook running:

```bash
pnpm exec storybook tools test run --changed        # the stories your uncommitted changes reach
pnpm exec storybook tools test run --changed main   # the same, for the whole branch
```

`--changed` follows imports, so editing `Badge` also runs `Field`. It is the quick loop, not the
gate: `pnpm nx test @fmmenchi/ui` still runs everything.

For a change somebody should look at, `pnpm exec storybook skills ui-review` prints how to build a
review page of just the affected stories. That one needs `pnpm nx storybook @fmmenchi/ui` running.
