import { Button } from '@fmmenchi/ui/button';
import { Heading } from '@fmmenchi/ui/heading';
import { SidePanel } from '@fmmenchi/ui/side-panel';
import { Link, useLocation } from 'react-router';

import { Cluster } from '../shared/components/layout/cluster';
import { ThemePreview } from '../shared/components/preview/theme-preview';
import { EditingSchemeSwitch } from '../shared/logic/url/editing-scheme';
import { withPreview } from '../shared/logic/url/preview-open';

/**
 * THE PREVIEW, DOCKED — a region of the shell rather than a box inside the content,
 * which is what it was first and read as a card floating in the page. `AppLayout` has
 * had an `<aside>` region all along: it places it by what it IS (`.layout > aside`),
 * gives it `--fm-size-aside`, makes the grid `nav main aside` when both are present,
 * and drops it to a row UNDER main below 64rem. None of that is this app's to write,
 * and none of it is a media query here.
 *
 * `SidePanel` renders an `<aside>`, so it does not sit in the region — it IS the
 * region, and it brings the four things the region has no opinion about: the surface,
 * its own scroll, the required name, and the tab stop a scroll container needs
 * (ADR-0021).
 *
 * THE RADIUS AND THREE BORDERS COME OFF, because a rail flush to the window has no
 * outside: rounded corners against the viewport edge are what "docked" is not. What
 * stays is the inline-start hairline, which is the only edge it actually has.
 *
 * PLACEMENT LIVES IN `styles.css`, because it differs either side of the shell's swap
 * and an inline style cannot ask a container query.
 */
export function PreviewRail() {
  const { pathname, search } = useLocation();

  return (
    <SidePanel
      label="Your theme"
      aria-labelledby="preview-rail-heading"
      className="theme-builder-rail"
      style={{
        borderRadius: 0,
        borderBlock: 'none',
        borderInlineEnd: 'none',
      }}
    >
      <Cluster align="baseline" justify="space-between">
        <Cluster gap="m">
          {/* IT NAMES THE RAIL, via `aria-labelledby` above: what a screen reader
              announces is then the words on screen. */}
          <Heading level={2} size="h3" id="preview-rail-heading">
            Your theme
          </Heading>
          {/* THE SAME CONTROL THE WIZARD'S TITLE CARRIES, over the same URL. It is here
              as well because step four has none — review answers for both themes — and
              the rail must still be steerable from that step. */}
          <EditingSchemeSwitch />
        </Cluster>
        {/* A GLYPH WITH A SEPARATE NAME: a lone "×" read aloud is "multiplication
            sign". And a LINK, not a button: closing the rail is dropping a search
            param, so the browser can do it. */}
        <Button
          as={Link}
          to={withPreview(pathname, search, false)}
          variant="ghost"
          size="sm"
          aria-label="Hide the preview"
        >
          ×
        </Button>
      </Cluster>

      <ThemePreview />
    </SidePanel>
  );
}
