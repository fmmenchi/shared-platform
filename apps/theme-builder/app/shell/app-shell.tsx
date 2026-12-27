import { AppLayout } from '@fmmenchi/ui/app-layout';
import { AppLayoutMain } from '@fmmenchi/ui/app-layout-main';
import type { CSSProperties, ReactNode } from 'react';
import { useLocation } from 'react-router';

import { modeOf } from '../shared/logic/url/mode';
import { isPreviewOpen } from '../shared/logic/url/preview-open';
import { AppFooter } from './app-footer';
import { AppHeader } from './app-header';
import { PreviewRail } from './preview-rail';
import { StepNav } from './step-nav';

/**
 * THE RAIL IS WIDER THAN THE SHELL'S DEFAULT, and it is retuned rather than overridden:
 * `--fm-size-aside` is a TOKEN precisely so a consumer can, which
 * `app-layout.module.css` says in as many words — "a sidebar's width is a measurement,
 * so it is a TOKEN, retuned by a theme exactly the way a colour is".
 *
 * 18rem is right for a details pane and wrong for this: at 288px the preview's own
 * buttons wrapped, so `Confirm`, `Disabled`, `solid` and `soft` came out on three lines
 * and a row of components stopped looking like a row. 26rem was the first answer and it
 * was not enough either — asked for wider twice, with a screenshot of `soft` still on a
 * line of its own. The arithmetic says why: `SidePanel` insets 1.5rem a side and the
 * scope another 2rem, so 7rem of a 26rem rail is padding and the scrollbar takes a
 * little more; 288px was left for a row that measures ~290px. 32rem leaves ~384px,
 * which holds that row with room and gives an Alert a line of its own — what the
 * deleted full-width page was for.
 *
 * CLAMPED TO THE SHELL rather than fixed, because the rail is taken OUT of `main`: at
 * 32rem flat, a 1024px shell (where the layout still puts the three columns side by
 * side) would leave 256px for the step. `cqi` is the shell's own inline size —
 * `AppLayout`'s outer element is the container, and the token is not
 * `@property`-registered, so the unit resolves where it is used — so the rail is 40% of
 * the shell between its old width and its new one: 512px from 1280px up, 416px below
 * 1040px, and the step keeps 60% of the shell minus the nav in between. Under the
 * shell's own `@xl` the rail stacks under `main` anyway.
 */
const RAIL_WIDTH = {
  '--fm-size-aside': 'clamp(26rem, 40cqi, 32rem)',
} as CSSProperties;

/**
 * THE SHELL IS ON THE DESIGN SYSTEM'S OWN THEME — light or dark as the system says,
 * or as the header's switcher pins it — and NEVER on the draft.
 *
 * The chrome — the header, the navigation, the wizard's controls, everything a
 * person clicks — renders under `:root` or under `[data-theme='dark']`, which are
 * `@fmmenchi/tokens`' two shipped presets (`scheme-choice.ts` decides which). Only
 * the preview subtree is wrapped in the draft. The reason is a failure mode rather
 * than tidiness: a draft with a contrast pair below its floor would otherwise take
 * down the controls that would fix it, and a builder you cannot read is a builder
 * you cannot recover from. That argument was once read as "the shell is light,
 * always"; it is about the DRAFT, and says nothing against dark mode.
 *
 * EVERY REGION IS THE DESIGN SYSTEM'S. `AppLayout` asks what is there rather than
 * taking props: a `<header>`, an `AppLayoutNav`, an `AppLayoutMain` and a
 * `<footer>` make the grid, and the navigation column becomes a drawer under 48rem
 * with nothing deciding it in JavaScript. This app is also the argument that the
 * design system can carry a real product, so it uses the parts rather than
 * hand-rolling a layout beside them.
 */
export function AppShell({ children }: { readonly children: ReactNode }) {
  const { pathname, search } = useLocation();

  return (
    // The classes are how `styles.css` pins the shell to the window, and makes `main`
    // the scroll container, while the rail is docked — see there.
    <AppLayout className="theme-builder-shell" style={RAIL_WIDTH}>
      <AppHeader />
      {/* Simple is one page: a list of steps beside it would be a list of elsewhere. */}
      {modeOf(pathname) === 'expert' && <StepNav />}
      <AppLayoutMain className="theme-builder-main">{children}</AppLayoutMain>
      {isPreviewOpen(search) && <PreviewRail />}
      <AppFooter />
    </AppLayout>
  );
}
