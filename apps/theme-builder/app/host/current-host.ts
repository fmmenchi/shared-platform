import { generatorHost } from './generator-host';
import { standaloneHost } from './standalone-host';
import type { ThemeHost } from './theme-host';

const PARAM = 't';
const STORAGE_KEY = 'fm-theme-builder:host-token';

let current: ThemeHost | undefined;

/**
 * Take the generator's one-time token out of the URL, BEFORE the router reads it.
 *
 * Every step link carries the whole query across (`useStepLink`), so a token left there
 * would travel into every link a person might copy. Kept in `sessionStorage`, so a
 * reload is still the same session and another tab is not.
 */
export function claimHostToken(): void {
  const url = new URL(window.location.href);
  const token = url.searchParams.get(PARAM);
  if (token === null) return;

  sessionStorage.setItem(STORAGE_KEY, token);
  url.searchParams.delete(PARAM);
  window.history.replaceState(window.history.state, '', url);
}

/** Decided once: who opened the page does not change while it is open. */
export function currentHost(): ThemeHost {
  if (current === undefined) {
    const token = sessionStorage.getItem(STORAGE_KEY);
    current = token === null ? standaloneHost : generatorHost(token);
  }
  return current;
}
