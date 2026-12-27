import { Nav } from '@fmmenchi/ui/nav';
import { NavLink } from '@fmmenchi/ui/nav-link';
import { Link, useLocation } from 'react-router';

import { Cluster } from '../shared/components/layout/cluster';
import { isPreviewOpen, withPreview } from '../shared/logic/url/preview-open';
import { ModeNav } from './mode-nav';
import { ThemeSwitcher } from './theme-switcher';
import { Wordmark } from './wordmark';

/**
 * What this is, how much of the theme you want to choose, and the two controls that are
 * not steps.
 *
 * THE MODE, AND THE CONTROL FOR IT, IN ONE PLACE. This was a `Badge` saying "Building"
 * or "Preview" while the thing that changed it was a fifth item in the sidebar, under a
 * hairline rule and the same shape as the four steps — so the header stated a mode it
 * could not change, the sidebar changed it without saying so, and the preview read as a
 * step. It is not one: nothing is decided there, and it is reachable at any time.
 *
 * TWO LINKS, NOT A `SegmentedControl`, which is what a mode switch looks like and the
 * wrong component for this. That one is a radio group (ADR-0025) and the design system
 * draws the line itself — "a tab list navigates the page, a radio group answers a
 * question". These navigate, so they are links: they work without JavaScript, they open
 * in a new tab on a middle click, and they are announced as what they are. `Tabs` is
 * out for the other half of the same sentence — it swaps a panel on one page rather
 * than moving between two routes.
 *
 * A SECOND NAV LANDMARK, which is why `label` is required and why both have one: a page
 * with two unnamed navigations gives a screen reader user a list of things all called
 * "navigation".
 *
 * THE TWO THINGS THAT ARE NOT STEPS, side by side: the shell's theme (a state you
 * press, so a toggle — `ThemeSwitcher`) and the preview (a navigation, so a link). Same
 * row, different components, and the difference is the point: ADR-0025's line between
 * the two runs through this header. The theme was a radio group of three until the
 * third option turned out to be the default — see `scheme-choice.ts`.
 */
export function AppHeader() {
  const { pathname, search } = useLocation();
  const railOpen = isPreviewOpen(search);

  return (
    <header
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--fm-space-inline-m)',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 'var(--fm-space-inset-m)',
        borderBlockEnd:
          'var(--fm-border-width-divider) solid var(--fm-color-border)',
      }}
    >
      <Cluster align="baseline">
        <Wordmark />
        {/* What it builds FOR, said once and in the chrome rather than on every page:
            a person arriving cold needs to know whose theme this is before they know
            what a rung is. */}
        <span
          style={{
            color: 'var(--fm-color-muted-foreground)',
            fontSize: 'var(--fm-text-sm)',
          }}
        >
          Theme builder · @fmmenchi/ui
        </span>
      </Cluster>

      <Cluster gap="m">
        <ModeNav />
        <ThemeSwitcher />
        <Nav label="View">
          <NavLink asChild current={railOpen}>
            <Link to={withPreview(pathname, search, !railOpen)}>
              Show the preview
            </Link>
          </NavLink>
        </Nav>
      </Cluster>
    </header>
  );
}
