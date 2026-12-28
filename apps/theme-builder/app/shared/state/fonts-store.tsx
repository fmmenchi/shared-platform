import type { Fonts } from '@fmmenchi/theme';
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface FontsStore {
  readonly fonts: Fonts;
  readonly setFonts: (fonts: Fonts) => void;
}

const FontsContext = createContext<FontsStore | undefined>(undefined);

/** ONE CHOICE FOR BOTH THEMES, as the corners are. */
export function FontsProvider({ children }: { readonly children: ReactNode }) {
  const [fonts, setFonts] = useState<Fonts>({});
  const value = useMemo(() => ({ fonts, setFonts }), [fonts]);

  return (
    <FontsContext.Provider value={value}>{children}</FontsContext.Provider>
  );
}

export function useFonts(): FontsStore {
  const value = useContext(FontsContext);
  if (!value) {
    throw new Error('useFonts must be used inside a FontsProvider.');
  }
  return value;
}
