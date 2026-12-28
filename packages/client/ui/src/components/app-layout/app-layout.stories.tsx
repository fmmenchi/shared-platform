import preview from '../../../.storybook/preview';
import { AppLayout } from './app-layout.component.js';
import { AppLayoutNav } from '../app-layout-nav/app-layout-nav.component.js';
import { AppLayoutNavColumn } from '../app-layout-nav-column/app-layout-nav-column.component.js';
import { AppLayoutNavDrawer } from '../app-layout-nav-drawer/app-layout-nav-drawer.component.js';
import { AppLayoutMain } from '../app-layout-main/app-layout-main.component.js';
import { Nav } from '../nav/nav.component.js';
import { NavLink } from '../nav-link/nav-link.component.js';
import { NavGroup } from '../nav-group/nav-group.component.js';

const meta = preview.meta({
  title: 'Components/Layout/AppLayout',
  component: AppLayout,
  // Required, and every story renders its own.
  args: { children: null },
  parameters: { layout: 'fullscreen' },
  argTypes: {
    children: {
      control: false,
      description:
        'The regions. `<header>`, `<aside>` and `<footer>` are your own elements; `AppLayoutNav` and `AppLayoutMain` are parts because they carry behaviour.',
      table: { type: { summary: 'ReactNode' } },
    },
  },
});

const nav = (
  <Nav label="Main" orientation="vertical">
    <NavLink href="#overview" current>
      Overview
    </NavLink>
    <NavGroup label="Reports">
      <NavLink href="#daily">Daily</NavLink>
      <NavLink href="#monthly">Monthly</NavLink>
    </NavGroup>
    <NavLink href="#settings">Settings</NavLink>
  </Nav>
);

/**
 * Tab once from the very top: the first thing you meet is **Skip to content**.
 * Narrow the viewport past `48rem` and the navigation column becomes a drawer —
 * no prop changes, and nothing decides it in JavaScript.
 */
export const Default = meta.story({
  render: (args) => (
    <AppLayout {...args}>
      <header style={{ padding: 'var(--fm-space-inset-m)' }}>
        <strong>Operator panel</strong>
      </header>
      <AppLayoutNav label="Main">{nav}</AppLayoutNav>
      <AppLayoutMain>
        <h1>Overview</h1>
        <p>
          The page scrolls; the navigation column sticks. The skip link lands
          here.
        </p>
      </AppLayoutMain>
      <footer style={{ padding: 'var(--fm-space-inset-m)' }}>© 2026</footer>
    </AppLayout>
  ),
});

/**
 * Add an `<aside>` and it is three columns — no prop, no second component. The
 * grid asks what is there.
 */
export const WithAside = meta.story({
  render: (args) => (
    <AppLayout {...args}>
      <header style={{ padding: 'var(--fm-space-inset-m)' }}>
        <strong>Documentation</strong>
      </header>
      <AppLayoutNav label="Main">{nav}</AppLayoutNav>
      <AppLayoutMain>
        <h1>Getting started</h1>
        <p>Nav on one side, "on this page" on the other.</p>
      </AppLayoutMain>
      <aside style={{ padding: 'var(--fm-space-inset-m)' }}>
        <Nav label="On this page" orientation="vertical">
          <NavLink href="#install">Install</NavLink>
          <NavLink href="#usage">Usage</NavLink>
        </Nav>
      </aside>
      <footer style={{ padding: 'var(--fm-space-inset-m)' }}>© 2026</footer>
    </AppLayout>
  ),
});

/**
 * No navigation column at all — a marketing or commerce page, whose nav lives
 * inside the header. Same component, one region fewer.
 */
export const WithoutNav = meta.story({
  render: (args) => (
    <AppLayout {...args}>
      <header style={{ padding: 'var(--fm-space-inset-m)' }}>
        <Nav label="Main">
          <NavLink href="#products">Products</NavLink>
          <NavLink href="#pricing">Pricing</NavLink>
        </Nav>
      </header>
      <AppLayoutMain>
        <h1>Everything you need</h1>
      </AppLayoutMain>
      <footer style={{ padding: 'var(--fm-space-inset-m)' }}>© 2026</footer>
    </AppLayout>
  ),
});

/**
 * The two forms holding DIFFERENT things — the case the slots exist for. Widen
 * and narrow the preview: the column carries the sections only, while the
 * drawer also absorbs the account links that a wide screen shows in the header.
 *
 * Note what the `<header>` holds, because it is the whole point: the drawer is
 * a SUPERSET of the column, and the two links the column leaves out are two
 * links the header still carries. Divergence that drops a destination instead
 * of relocating it is functionality lost at 320px — WCAG 1.4.10 — and with two
 * slots that is a one-line mistake.
 *
 * Only the form in play is rendered, so the other slot is not hidden markup.
 */
export const DivergentForms = meta.story({
  render: (args) => (
    <AppLayout {...args}>
      <header
        style={{
          display: 'flex',
          gap: 'var(--fm-space-inline-m)',
          justifyContent: 'space-between',
          padding: 'var(--fm-space-inset-m)',
        }}
      >
        <strong>Docs</strong>
        <Nav label="Account">
          <NavLink href="/account">Account</NavLink>
          <NavLink href="/sign-out">Sign out</NavLink>
        </Nav>
      </header>
      <AppLayoutNav label="Main">
        <AppLayoutNavColumn>
          <Nav label="Main" orientation="vertical">
            <NavLink href="#install">Install</NavLink>
            <NavLink href="#usage">Usage</NavLink>
          </Nav>
        </AppLayoutNavColumn>
        <AppLayoutNavDrawer>
          <Nav label="Main" orientation="vertical">
            <NavLink href="#install">Install</NavLink>
            <NavLink href="#usage">Usage</NavLink>
            {/* Not extra destinations — the header's, brought down here because
                on a phone the header has no room for them. */}
            <NavLink href="/account">Account</NavLink>
            <NavLink href="/sign-out">Sign out</NavLink>
          </Nav>
        </AppLayoutNavDrawer>
      </AppLayoutNav>
      <AppLayoutMain>
        <h1>Install</h1>
      </AppLayoutMain>
      <footer style={{ padding: 'var(--fm-space-inset-m)' }}>© 2026</footer>
    </AppLayout>
  ),
});
