import type { SerializedDeclarations } from '../shared/state/declarations';
import type { ThemeFile } from '../shared/logic/theme/theme-file';

/** One brand, whole: a theme is two themes. */
export interface ThemePair {
  readonly light: ThemeFile;
  readonly dark: ThemeFile;
}

/** What came of handing a theme over. */
export type Delivery =
  | { readonly status: 'delivered' }
  | { readonly status: 'refused'; readonly problems: readonly string[] };

/**
 * WHO THE WIZARD IS RUNNING FOR (ADR-0033 §3).
 *
 * It needs two things from outside — where the reference comes from, and where the
 * result goes — and nothing else in the app asks. So the same app is the generator's
 * interface and a page of its own, and neither writes into a workspace: the generator
 * alone does that.
 */
export interface ThemeHost {
  readonly kind: 'standalone' | 'generator';
  /** `bundled` is what the app was built with, for the host that has nothing better. */
  reference(
    bundled: () => Promise<SerializedDeclarations>,
  ): Promise<SerializedDeclarations>;
  deliver(name: string, themes: ThemePair): Promise<Delivery>;
}
