import { AppLayoutNav } from '@fmmenchi/ui/app-layout-nav';
import { Nav } from '@fmmenchi/ui/nav';
import { NavLink } from '@fmmenchi/ui/nav-link';
import { Link, useLocation } from 'react-router';

import { STEPS, slugOf } from '../shared/logic/url/steps';
import { useStepLink } from '../shared/logic/url/use-step-link';

/**
 * THE STEPS ARE FLAT, and they were inside a `NavGroup` until it was looked at in a
 * browser. `NavGroup` is a DISCLOSURE — its own docs say "a set of links that opens" —
 * and in a sidebar it renders `hidden` and starts closed. So the four steps were in the
 * DOM and invisible, behind a click, while the comment right here claimed the sidebar
 * existed "so the wizard is navigable without the stepper". It was not.
 *
 * A disclosure is right for a section you collapse AWAY from something. There is
 * nothing else in this sidebar: the four steps ARE its content — the preview left it
 * for the header, where the mode it changes was already being reported. Four links do
 * not need a lid, and there is no `defaultOpen` to ask for — which is the correct API
 * for that component and the wrong component for this job.
 *
 * THERE IS ALSO NO "BUILD" LINK, and there was one. It pointed at `/`, which was step
 * one's route — so it and "Brand colours" were two items for one page, and its
 * `current={!onPreview}` made it claim `aria-current` on EVERY step: measured, two
 * current pages announced in one nav.
 *
 * The steps are repeated here at all because the stepper is chrome for ORIENTATION and
 * reads best as a row. Two views of one list, both from `STEPS`.
 */
export function StepNav() {
  const { pathname } = useLocation();
  const stepLink = useStepLink();
  const current = slugOf(pathname);

  return (
    <AppLayoutNav label="Main">
      <Nav label="Main" orientation="vertical">
        {/* `asChild` WITH THE ROUTER'S OWN LINK. A bare `href` renders a plain anchor,
            and every click was then a FULL DOCUMENT LOAD that threw away the whole
            wizard: a brand colour set to `#aa3311` came back `#3072c1`, and the theme
            exported afterwards was the design system's own.

            `current` stays ours: React Router's `NavLink` would compute a second
            `aria-current`, and two current pages in one nav is a bug this app had. */}
        {STEPS.map((step) => (
          <NavLink key={step.slug} asChild current={step.slug === current}>
            <Link to={stepLink(step.slug)}>{step.label}</Link>
          </NavLink>
        ))}
      </Nav>
    </AppLayoutNav>
  );
}
