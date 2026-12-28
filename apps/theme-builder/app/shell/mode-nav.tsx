import { Nav } from '@fmmenchi/ui/nav';
import { NavLink } from '@fmmenchi/ui/nav-link';
import { Link, useLocation } from 'react-router';

import { modeOf, useModeLink, type Mode } from '../shared/logic/url/mode';

const MODES: ReadonlyArray<readonly [Mode, string]> = [
  ['simple', 'Simple'],
  ['expert', 'Expert'],
];

/** Links and not a `SegmentedControl`: they go to another page (ADR-0013). */
export function ModeNav() {
  const current = modeOf(useLocation().pathname);
  const modeLink = useModeLink();

  return (
    <Nav label="Mode">
      {MODES.map(([mode, label]) => (
        <NavLink key={mode} asChild current={mode === current}>
          <Link to={modeLink(mode)}>{label}</Link>
        </NavLink>
      ))}
    </Nav>
  );
}
