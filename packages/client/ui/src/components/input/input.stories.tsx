import preview from '../../../.storybook/preview';
import type { ComponentProps } from 'react';
import { Input } from './input.component.js';

const meta = preview.meta({
  title: 'Components/Inputs/Input',
  component: Input,
  args: { placeholder: 'you@example.com', size: 'md' },
  argTypes: {
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
      description:
        'Height, matching Button (sm 32 · md 36 · lg 44) so controls and buttons align.',
      table: {
        type: { summary: "'sm' | 'md' | 'lg'" },
        defaultValue: { summary: "'md'" },
      },
    },
    'aria-invalid': {
      control: 'boolean',
      description:
        'The native attribute your form library sets — drives the error styling.',
      table: { type: { summary: 'boolean' } },
    },
    disabled: { control: 'boolean', table: { type: { summary: 'boolean' } } },
  },
});

const Field = ({
  label,
  ...props
}: { label: string } & ComponentProps<typeof Input>) => (
  <label style={{ display: 'grid', gap: 'var(--fm-space-internal-xs)' }}>
    {label}
    <Input {...props} />
  </label>
);

/** The default control surface (drives the Props table). Always give it a label. */
export const Default = meta.story({
  render: (args) => <Field label="Email" {...args} />,
});

/** sm · md · lg — the same heights as Button. */
export const Sizes = meta.story({
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--fm-space-stack-s)' }}>
      <Field label="Small" size="sm" placeholder="sm" />
      <Field label="Medium" size="md" placeholder="md" />
      <Field label="Large" size="lg" placeholder="lg" />
    </div>
  ),
});

/** States: default, invalid (via `aria-invalid`), disabled. */
export const States = meta.story({
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--fm-space-stack-s)' }}>
      <Field label="Default" placeholder="Type here" />
      <Field label="Invalid" aria-invalid placeholder="Bad value" />
      <Field label="Disabled" disabled placeholder="Can’t type" />
    </div>
  ),
});

/**
 * Native input types work — it's a transparent `<input>`.
 *
 * All but two: `type="date"` and `type="time"` are refused (ADR-0027), and this
 * canvas used to render a live native date picker directly above the section
 * explaining that it is not accepted. It then used `type="time"` as the stand-in
 * "with none of the locale problem", which was written without measuring and is
 * false — a native time field draws the same 24-hour reading whatever locale
 * the page declares. Reach for `DateInput` and `TimeInput`.
 */
export const Types = meta.story({
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--fm-space-stack-s)' }}>
      <Field label="Email" type="email" placeholder="you@example.com" />
      <Field label="Password" type="password" placeholder="••••••••" />
      <Field label="Amount" type="number" inputMode="numeric" placeholder="0" />
      <Field label="Website" type="url" placeholder="https://" />
    </div>
  ),
});
