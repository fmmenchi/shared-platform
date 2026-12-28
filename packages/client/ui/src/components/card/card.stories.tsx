import preview from '../../../.storybook/preview';
import { Card } from './card.component.js';
import { CardTitle } from '../card-title/card-title.component.js';
import { CardCover } from '../card-cover/card-cover.component.js';
import { CardActions } from '../card-actions/card-actions.component.js';
import { Button } from '../button/button.component.js';

const meta = preview.meta({
  title: 'Components/Layout/Card',
  component: Card<'div'>,
  subcomponents: { CardTitle, CardCover, CardActions },
  // Required, and every story renders its own.
  args: { children: null },
  argTypes: {
    children: {
      control: false,
      description:
        'Whatever the card holds. `CardTitle`, `CardCover` and `CardActions` are parts because each carries CSS a consumer gets wrong; everything else is your own markup.',
      table: { type: { summary: 'ReactNode' } },
    },
    // Curated because docgen cannot read the polymorphic signature — the
    // component-docs rule is that EVERY own prop appears.
    as: {
      control: 'select',
      options: ['div', 'article', 'section', 'li', 'a'],
      description:
        'The element the card is. Constrained to what a container may legally be; `a` is the one-destination tile, and a DOM guard warns if interactive content ends up inside it.',
      table: {
        type: { summary: "'div' | 'article' | 'section' | 'li' | 'a'" },
        defaultValue: { summary: "'div'" },
      },
    },
    variant: {
      control: 'select',
      options: ['outlined', 'filled'],
      description: 'Paint. Spacing comes from tokens, not from the variant.',
      table: {
        type: { summary: "'outlined' | 'filled'" },
        defaultValue: { summary: "'outlined'" },
      },
    },
  },
});

/** A card holds one thing and decides nothing about what it is. */
export const Default = meta.story({
  render: (args) => (
    <Card {...args} style={{ maxWidth: '22rem' }}>
      <CardTitle level={3}>Weekly digest</CardTitle>
      <p>Four things happened this week that are worth ninety seconds.</p>
    </Card>
  ),
});

/**
 * Give `CardTitle` a destination and **the whole card becomes clickable** —
 * hover anywhere. The anchor is still only around the title, so a screen
 * reader announces "Weekly digest, link" rather than reading the card out.
 */
export const Linked = meta.story({
  render: (args) => (
    <Card {...args} style={{ maxWidth: '22rem' }}>
      <CardTitle level={3} href="/digest">
        Weekly digest
      </CardTitle>
      <p>Four things happened this week that are worth ninety seconds.</p>
    </Card>
  ),
});

/**
 * `CardCover` reaches the edges by cancelling exactly the card's padding, and
 * rounds its own corners — the card deliberately does not clip its contents,
 * because that would clip the focus ring of everything inside it too.
 */
export const WithMedia = meta.story({
  render: (args) => (
    <Card {...args} style={{ maxWidth: '22rem' }}>
      <CardCover
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Crect width='16' height='9' fill='%23b8c4d9'/%3E%3C/svg%3E"
        alt=""
      />
      <CardTitle level={3} href="/digest">
        Weekly digest
      </CardTitle>
      <p>Four things happened this week.</p>
    </Card>
  ),
});

/**
 * The two things that only mean something **in a grid**: the actions row pins
 * itself to the bottom, so cards with summaries of different lengths still line
 * their buttons up — and it sits above the title's invisible layer, so the
 * buttons stay clickable on a card that is itself a link.
 */
export const InAGrid = meta.story({
  render: (args) => (
    <div
      style={{
        display: 'grid',
        gap: 'var(--fm-space-inset-m)',
        gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))',
      }}
    >
      <Card {...args}>
        <CardTitle level={3} href="/digest">
          Weekly digest
        </CardTitle>
        <p>Short.</p>
        <CardActions>
          <Button variant="secondary">Save</Button>
        </CardActions>
      </Card>
      <Card {...args}>
        <CardTitle level={3} href="/report">
          Quarterly report
        </CardTitle>
        <p>
          A longer summary, which is the only situation in which pinning the
          actions to the bottom does anything at all.
        </p>
        <CardActions>
          <Button variant="secondary">Save</Button>
          <Button variant="ghost">Share</Button>
        </CardActions>
      </Card>
    </div>
  ),
});

/** A shadow instead of a hairline, for a card that floats above content. */
export const Elevated = meta.story({
  args: { variant: 'elevated' },
  render: (args) => (
    <Card {...args} style={{ maxWidth: '22rem' }}>
      <CardTitle level={3}>Weekly digest</CardTitle>
      <p>Four things happened this week.</p>
    </Card>
  ),
});
