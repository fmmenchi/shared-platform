import { useCallback, useEffect, useSyncExternalStore } from 'react';

import type { Scheme } from '../../state/stores/declarations';
import {
  DARK_QUERY,
  STORAGE_KEY,
  applyScheme,
  isScheme,
  resolveScheme,
  type ThemeChoice,
} from './scheme-choice';

/** A tiny event bus for the same-document case `storage` events do not cover. */
const CHANGE_EVENT = 'fm-theme-builder:theme-change';

function readChoice(): ThemeChoice {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isScheme(stored) ? stored : null;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** On the server, and during hydration, nothing is pinned: follow the system. */
const choiceServerSnapshot = (): ThemeChoice => null;

/**
 * WHAT THE OS PREFERS, AS A STORE rather than as an effect. `matchMedia` is external
 * state with a subscription, which is exactly what `useSyncExternalStore` is for, and
 * reading it this way is what makes the two-state UI possible at all: the toggle has
 * to render the RESOLVED scheme (there is no `system` button left to render instead),
 * so the resolution has to happen during render.
 *
 * The server cannot know the preference, so it reports light — and the primitive
 * handles the rest by design: it renders `getServerSnapshot` during hydration and
 * re-renders with the real value immediately after, so there is no hydration mismatch
 * to suppress. The page itself never flashes, because `BOOT_SCRIPT` painted the right
 * preset before React existed; only `aria-pressed` settles a tick later.
 */
function subscribeSystem(onChange: () => void): () => void {
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const readSystemPrefersDark = (): boolean =>
  window.matchMedia(DARK_QUERY).matches;

const systemServerSnapshot = (): boolean => false;

/**
 * The scheme in force, and a setter that pins one.
 *
 * `useSyncExternalStore` twice rather than `useState` seeded from storage, because
 * both sources ARE external — `localStorage` and `matchMedia` — and because hydration
 * has to render what the server rendered before it may show the real values.
 *
 * The effect below only APPLIES the resolved scheme to the document. It touches the
 * DOM, not state: keeping the media query in a store rather than in an effect is what
 * leaves it with that single job.
 */
export function useScheme(): readonly [Scheme, (next: Scheme) => void] {
  const choice = useSyncExternalStore(
    subscribe,
    readChoice,
    choiceServerSnapshot,
  );
  const systemPrefersDark = useSyncExternalStore(
    subscribeSystem,
    readSystemPrefersDark,
    systemServerSnapshot,
  );

  const scheme = resolveScheme(choice, systemPrefersDark);

  useEffect(() => {
    applyScheme(document.documentElement, scheme);
  }, [scheme]);

  const setScheme = useCallback((next: Scheme) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage refused (private mode, quota): the choice still applies for this
      // page through the event below; it just will not survive a reload.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return [scheme, setScheme] as const;
}
