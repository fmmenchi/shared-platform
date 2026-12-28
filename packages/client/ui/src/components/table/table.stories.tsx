import type { Meta, StoryObj } from '@storybook/react-vite';
import { Table } from './table.component.js';
import { TableBody } from '../table-body/table-body.component.js';
import { TableCell } from '../table-cell/table-cell.component.js';
import { TableHead } from '../table-head/table-head.component.js';
import { TableHeaderCell } from '../table-header-cell/table-header-cell.component.js';
import { TableRow } from '../table-row/table-row.component.js';
import { TableFoot } from '../table-foot/table-foot.component.js';
import { useTableSort } from './use-table-sort.js';
import { useRowSelection } from './use-row-selection.js';
import { useTableFilters } from './use-table-filters.js';
import { useColumnWidths } from './use-column-widths.js';
import { useRowExpansion } from './use-row-expansion.js';
import { TableToolbar } from '../table-toolbar/table-toolbar.component.js';
import { TableColumnsMenu } from '../table-columns-menu/table-columns-menu.component.js';
import { useColumnVisibility } from './use-column-visibility.js';
import { useColumnOrder } from './use-column-order.js';
import { ToolbarItem } from '../toolbar-item/toolbar-item.component.js';
import { Button } from '../button/button.component.js';
import type { Column } from './table.types.js';

interface Person {
  id: string;
  name: string;
  city: string;
  age: number;
}

const people: Person[] = [
  { id: '1', name: 'Àlice Rossi', city: 'Aosta', age: 34 },
  { id: '2', name: 'Bruno Conti', city: 'Milano', age: 9 },
  { id: '3', name: 'Carla Neri', city: 'Zurigo', age: 41 },
];

const columns: Column<Person>[] = [
  { key: 'name', header: 'Nome', rowHeader: true },
  { key: 'city', header: 'Città' },
  { key: 'age', header: 'Età', align: 'end' },
];

const meta: Meta<typeof Table<Person>> = {
  title: 'Components/Data display/Table',
  component: Table,
  subcomponents: { TableToolbar },
  // The Props table is CURATED here (react-docgen can't derive it).
  argTypes: {
    caption: {
      control: 'text',
      description:
        'What the table is, as a real `<caption>`. Required: assistive technology lists the tables on a page, and without a name they are identical entries.',
      table: { type: { summary: 'ReactNode' } },
    },
    density: {
      control: 'inline-radio',
      options: ['comfortable', 'compact'],
      description: 'How much air a row gets.',
      table: { type: { summary: "'comfortable' | 'compact'" } },
    },
    busy: {
      control: 'boolean',
      description:
        'Something is arriving. Describes the element, not where the data comes from — a background refetch is busy while the old rows are still on screen.',
      table: { type: { summary: 'boolean' } },
    },
    columns: { control: false, table: { type: { summary: 'Column<T>[]' } } },
    rows: { control: false, table: { type: { summary: 'readonly T[]' } } },
    getRowId: {
      control: false,
      description:
        "The row's identity — and the same value you would use as a React `key`. An array index makes React reuse the wrong nodes after a sort, and the focus and selection that follow them look like the table's bug.",
      table: { type: { summary: '(row: T) => string' } },
    },
    empty: {
      control: 'text',
      description:
        'Shown in place of the body when there are no rows. Defaults to the design system’s own wording rather than being absent, because an empty `<tbody>` reads as "still loading" on screen and says nothing at all to a screen reader.',
      table: { type: { summary: 'ReactNode' } },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Table<Person>>;

/**
 * The columns are declared, not written as markup — which is what makes the
 * header and the body impossible to disagree with each other.
 *
 * Free here: `scope="col"` on every header, `scope="row"` on the name column
 * (it is `rowHeader`), the caption as the table's accessible name, and the
 * numeric column right-aligned with tabular figures — declared once, not
 * repeated on every cell.
 */
export const Default: Story = {
  args: {
    caption: 'Persone',
    rows: people,
    columns,
    getRowId: (p: Person) => p.id,
  },
};

/**
 * Sorting, and the four lines that buy it. Click a header: ascending,
 * descending, then back to the order the data arrived in — the third stop
 * matters, because a two-state toggle leaves no way back.
 *
 * What arrives without a comparator being written: "Àosta" before "Zurigo"
 * (`<` would put every accented word after `z`), 9 before 10 rather than "10"
 * before "9", `aria-sort` on exactly the column in force, a real `Button` in
 * the header with the focus ring that comes with it, and the change announced
 * in the reader's language.
 */
export const Sortable: Story = {
  render: function Render() {
    const sort = useTableSort(people, { defaultSortKey: 'name' });

    return (
      <Table
        caption="Persone"
        rows={sort.rows}
        getRowId={(p) => p.id}
        columns={[
          { key: 'name', header: 'Nome', rowHeader: true, sortable: true },
          { key: 'city', header: 'Città', sortable: true },
          { key: 'age', header: 'Età', align: 'end', sortable: true },
        ]}
        {...sort.props}
      />
    );
  },
};

/**
 * Selectable rows. The checkbox column is drawn by the table rather than
 * written as a `cell`, because the part that goes wrong is not the box — it is
 * what the box is CALLED: each one is labelled by its own row's header, so a
 * screen reader hears "Select Zurigo" instead of the fifth of five identical
 * "Select row".
 *
 * The header box carries three states, and the mixed one is the interesting
 * one: the DOM has no attribute for it, only a property, which is why it is our
 * `Checkbox` and not a bare `<input>`.
 *
 * Note what is deliberately absent: `aria-selected`. It belongs to `grid` and
 * `treegrid`, so a row in a `table` cannot announce that it is selected — the
 * checkbox carries the state for everybody, which is also why it is not
 * optional.
 */
/**
 * Which columns the table is showing, decided in the toolbar.
 *
 * A DECISION ABOUT THE VIEW, so it sits where the other view controls do — a
 * header cell's menu decides things about THAT column, and a control for which
 * columns exist, tucked inside one of them, is a control nobody finds.
 *
 * `Table` learns nothing about any of it: `useColumnVisibility` hands back
 * fewer columns and the table draws fewer columns, the same silence it keeps
 * about where the rows came from.
 *
 * Two entries refuse to go, each saying which reason applies. `Nome` names the
 * rows — hide it and a screen reader announces every cell as "column 3, 47",
 * with nothing on screen to say anything went wrong. And whichever is last
 * standing refuses too, because an empty grid under a caption reads as broken
 * rather than chosen.
 */
export const ColumnVisibility: Story = {
  render: function Render() {
    const visibility = useColumnVisibility({ columns });

    return (
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        <TableToolbar label="Vista">
          <ToolbarItem>
            <TableColumnsMenu {...visibility.menuProps} />
          </ToolbarItem>
        </TableToolbar>
        <Table
          caption="Persone"
          rows={people}
          getRowId={(p) => p.id}
          columns={visibility.columns}
        />
      </div>
    );
  },
};

/**
 * Which columns, and in what order — one control for both, because they are the
 * same kind of decision about the view.
 *
 * Each entry says where it sits, and Alt with the arrow keys moves it. The
 * gesture is announced once, on the menu, rather than repeated in every entry:
 * four identical clauses read on every arrow press is noise, not help.
 *
 * The two hooks compose and neither learns about the other — `useColumnOrder`
 * hands its columns to `useColumnVisibility`, which hands what is left to the
 * table. Drag will be a second way to call the same `move`, so nothing here has
 * to change for it.
 */
export const ColumnOrder: Story = {
  render: function Render() {
    const order = useColumnOrder({ columns });
    const visibility = useColumnVisibility({ columns: order.columns });

    return (
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        <TableToolbar label="Vista">
          <ToolbarItem>
            <TableColumnsMenu {...visibility.menuProps} {...order.menuProps} />
          </ToolbarItem>
        </TableToolbar>
        <Table
          caption="Persone"
          rows={people}
          getRowId={(p) => p.id}
          columns={visibility.columns}
        />
      </div>
    );
  },
};

export const Selectable: Story = {
  render: function Render() {
    const selection = useRowSelection();

    return (
      <Table
        caption="Persone"
        rows={people}
        getRowId={(p) => p.id}
        columns={columns}
        {...selection.props}
      />
    );
  },
};

/**
 * The bar that says what is picked — and offers the one thing the table cannot.
 *
 * `Table` announces a change once and falls silent, which is right for an
 * announcement and useless as a state: nothing on screen answers "how many?" a
 * minute later. This does, for everybody, and it is deliberately NOT a live
 * region — two of them over one fact would say it twice.
 *
 * Tick the header box with `total` set and the escalation appears: three rows
 * are on screen, two thousand matched the query, and only the consumer knows
 * that. Taking it produces the `exclude` rule — "everything except these" —
 * which until this bar existed nothing in the package could reach.
 *
 * The actions are a `Toolbar`, so six bulk actions cost ONE tab stop rather
 * than six, and clearing gives focus back to the checkbox it came from instead
 * of dropping it on `<body>`.
 */
export const BulkActions: Story = {
  render: function Render() {
    const selection = useRowSelection({ total: 2450 });

    return (
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {/* ABOVE the table, and that is a reversal. As a bar that APPEARED
            when you selected, it had to come after: forward Tab never reached
            actions that materialised behind the reader. Permanent, it is not a
            surprise — and the filters that will share it DESCRIBE what you are
            about to read, which is worthless after the rows. */}
        <TableToolbar {...selection.toolbarProps}>
          <ToolbarItem>
            <Button variant="ghost" size="sm">
              Esporta
            </Button>
          </ToolbarItem>
          <ToolbarItem>
            <Button variant="ghost" size="sm">
              Elimina
            </Button>
          </ToolbarItem>
        </TableToolbar>
        <Table
          caption="Persone"
          rows={people}
          getRowId={(p) => p.id}
          columns={columns}
          {...selection.props}
        />
      </div>
    );
  },
};

/**
 * The filter lives IN the header — a trigger that opens an editor, not a box
 * sitting under the column heading. A permanent input is a tab stop on every
 * filterable column whether anybody is filtering or not; the trigger is one
 * stop, and what it opens lasts as long as the reader is editing.
 *
 * It applies rather than filtering as you type: the draft is held until Apply —
 * or until Enter, because it is a real form — since rows disappearing per
 * keystroke is the silent change sorting had, at a higher rate.
 *
 * Two channels for one fact, and neither of them is colour: the trigger's
 * accessible name becomes "Filtra Città, attualmente Milano", and the toolbar
 * above states the whole rule and offers the one control that undoes it all.
 */
export const Filterable: Story = {
  render: function Render() {
    const filters = useTableFilters(people, {
      defaultFilters: { city: 'Milano' },
    });

    return (
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        <TableToolbar
          {...filters.toolbarProps}
          filterLabels={{ name: 'Nome', city: 'Città' }}
          total={people.length}
        />
        <Table
          caption="Persone"
          rows={filters.rows}
          getRowId={(p) => p.id}
          columns={[
            { key: 'name', header: 'Nome', rowHeader: true, filterable: true },
            { key: 'city', header: 'Città', filterable: true },
            { key: 'age', header: 'Età', align: 'end' },
          ]}
          {...filters.props}
        />
      </div>
    );
  },
};

/**
 * The header stays while the rows go past — and it brings its scroller with it,
 * because `position: sticky` with nothing scrolling around it pins to the
 * VIEWPORT: the header of a table halfway down a page would ride over
 * everything above it.
 *
 * That scroller is why this is more than a CSS line. A region that scrolls has
 * to be reachable by keyboard — somebody who cannot use a pointer has no other
 * way to reach the rows below the fold — so it takes a tab stop, and a tab stop
 * with no name is an entry a screen reader announces as nothing. It borrows the
 * `<caption>`, which is already the table's name.
 *
 * How tall it is belongs to the box you put it in, which is where layout
 * belongs. Given no constraint it does not scroll and the header is a no-op
 * rather than a bug.
 */
export const StickyHeader: Story = {
  render: function Render() {
    const many = Array.from({ length: 24 }, (_, index) => ({
      id: String(index),
      name: `Persona ${index + 1}`,
      city: ['Aosta', 'Milano', 'Zurigo'][index % 3] as string,
      age: 20 + index,
    }));

    return (
      <Table
        caption="Persone"
        rows={many}
        getRowId={(p) => p.id}
        columns={columns}
        stickyHeader
        // The box that is actually laid out, so this is where its height goes.
        // A DEFINITE one: `max-block-size` on an ancestor resolves the
        // container's own percentage to `none`, and then nothing scrolls, the
        // header never sticks, and the table overflows the box you constrained.
        scrollProps={{ style: { blockSize: '16rem' } }}
      />
    );
  },
};

/**
 * Declared widths. `width` takes any CSS length — `ch` is usually the right
 * unit for text, because it is the width of a "0" and stays right when the
 * reader changes their font size, which a `rem` does not.
 *
 * Declaring one puts the table in `table-layout: fixed`, and that is the point
 * rather than a side effect: under the automatic algorithm a width is a
 * suggestion the browser overrides whenever the content is wider, so the
 * declaration would sometimes do nothing and never say so. What it costs is
 * stated too — content no longer widens its column, so long text wraps.
 *
 * This is the declarative half — decided once by whoever built the table. The
 * half where the reader decides is `Resizable`.
 */
export const DeclaredWidths: Story = {
  args: {
    caption: 'Persone',
    rows: people,
    getRowId: (p: Person) => p.id,
    columns: [
      { key: 'name', header: 'Nome', rowHeader: true },
      { key: 'city', header: 'Città', width: '10ch' },
      { key: 'age', header: 'Età', align: 'end', width: '6ch' },
    ],
  },
};

/**
 * The border between two columns, made movable — and reachable three ways,
 * because a draggable border serves exactly one group of people.
 *
 * Drag it, or focus it and use the arrows (`Shift` for a bigger step, `Home`
 * for the minimum, `End` for the table's width, `Enter` to put it back). Or
 * click it once: it LATCHES, the pointer then moves the border with nothing
 * held down, and the next click finishes it. That third path is WCAG 2.5.7,
 * which a keyboard does not satisfy — it exists for people who use a pointer
 * and cannot hold a button while moving it.
 *
 * The last column has no handle: its trailing edge is the edge of the table.
 * And `Citt\u00e0` opts out with `resizable: false`, which is how one column
 * stays put in a table where the rest move.
 *
 * Two costs, drawn rather than hidden: the table is in `table-layout: fixed`
 * before anything is dragged, and the cells take a wider inline padding so the
 * 24px handle straddling each boundary stays clear of the heading and of the
 * filter control.
 */
export const Resizable: Story = {
  render: function Render() {
    const widths = useColumnWidths();

    return (
      <Table
        caption="Persone"
        rows={people}
        getRowId={(p) => p.id}
        columns={[
          { key: 'name', header: 'Nome', rowHeader: true, sortable: true },
          { key: 'city', header: 'Citt\u00e0', resizable: false },
          { key: 'age', header: 'Et\u00e0', align: 'end' },
        ]}
        resizableColumns
        {...widths.props}
      />
    );
  },
};

/**
 * A row that opens a panel under it — the first thing the column model cannot
 * express, and the first place a `<table>`'s ARIA runs out.
 *
 * The state is on the BUTTON, not on the row: `aria-expanded` is listed for
 * `row`, but only inside a `grid` or `treegrid`, so on a row in a table it is
 * not announced. The button points at the detail row with `aria-controls`, and
 * that row is rendered while it is shut and merely `hidden` — a reference to an
 * element that is not in the document is a promise to nobody.
 *
 * Each control is named after its own row, for the reason the checkboxes are: a
 * column of chevrons all called "Show details" is a column a screen reader
 * cannot navigate.
 */
export const ExpandableRows: Story = {
  render: function Render() {
    const expansion = useRowExpansion();

    return (
      <Table
        caption="Persone"
        rows={people}
        getRowId={(p) => p.id}
        columns={columns}
        renderDetail={(person) => (
          <dl style={{ display: 'grid', gap: '0.25rem', margin: 0 }}>
            <div>
              <dt style={{ display: 'inline', fontWeight: 600 }}>
                Citt\u00e0:{' '}
              </dt>
              <dd style={{ display: 'inline', margin: 0 }}>{person.city}</dd>
            </div>
            <div>
              <dt style={{ display: 'inline', fontWeight: 600 }}>Et\u00e0: </dt>
              <dd style={{ display: 'inline', margin: 0 }}>{person.age}</dd>
            </div>
          </dl>
        )}
        {...expansion.props}
      />
    );
  },
};

/** Same table, tighter rows. */
export const Compact: Story = {
  args: {
    caption: 'Persone',
    rows: people,
    columns,
    getRowId: (p: Person) => p.id,
    density: 'compact',
  },
};

/**
 * With no rows the body carries one cell spanning the whole table — and the
 * `colSpan` is counted from the column list, not typed by hand, so it cannot be
 * wrong the day a column is added.
 */
export const Empty: Story = {
  args: {
    caption: 'Persone',
    rows: [],
    columns,
    getRowId: (p: Person) => p.id,
    empty: 'Nessuna persona trovata.',
  },
};

/**
 * `busy` while something is arriving. The rows stay on screen — which is the
 * point: it says "there is more coming", not "there is nothing yet".
 */
export const Busy: Story = {
  args: {
    caption: 'Persone',
    rows: people,
    columns,
    getRowId: (p: Person) => p.id,
    busy: true,
  },
};

/**
 * The parts, for a layout the column model cannot express. Dropping to them is
 * decomposition, not a second component: the same relationship `Field` has to
 * `FormInput`.
 *
 * Note what the parts give up: inside a section, `scope` is still derived — but
 * a header cell composed OUTSIDE `TableHead` or `TableBody` cannot be worked
 * out, so none is written and a development warning says so.
 */
export const Composed: Story = {
  render: () => (
    <Table caption="Persone">
      <TableFoot>
        <TableRow>
          <TableHeaderCell>Totale</TableHeaderCell>
          <TableCell align="end">
            {people.reduce((sum, p) => sum + p.age, 0)}
          </TableCell>
        </TableRow>
      </TableFoot>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Nome</TableHeaderCell>
          <TableHeaderCell align="end">Età</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {people.map((p) => (
          <TableRow key={p.id}>
            <TableHeaderCell>{p.name}</TableHeaderCell>
            <TableCell align="end">{p.age}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};
