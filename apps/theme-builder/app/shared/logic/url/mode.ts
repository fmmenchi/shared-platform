import { useCallback } from 'react';
import { useLocation } from 'react-router';

import { isPreviewOpen, withPreview } from './preview-open';
import { FIRST_STEP, pathOf } from './steps';

/**
 * HOW MUCH OF THE THEME A PERSON IS ASKED FOR (ADR-0033 §2). Simple is expert with the
 * defaults filled in: one page over the same stores, so changing mode loses nothing.
 *
 * In the PATH, because the two are different pages and not one page with a setting.
 */
export type Mode = 'simple' | 'expert';

export const SIMPLE_PATH = '/simple';

export function modeOf(pathname: string): Mode {
  return pathname.replace(/\/+$/, '') === SIMPLE_PATH ? 'simple' : 'expert';
}

/** Where a mode starts, keeping the preview and the scheme as they are. */
export function useModeLink(): (mode: Mode) => string {
  const { search } = useLocation();
  return useCallback(
    (mode) =>
      withPreview(
        mode === 'simple' ? SIMPLE_PATH : pathOf(FIRST_STEP),
        search,
        isPreviewOpen(search),
      ),
    [search],
  );
}
