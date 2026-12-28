import type { Radius } from '@fmmenchi/theme';
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface RadiusStore {
  readonly radius: Radius;
  readonly setRadius: (radius: Radius) => void;
}

const RadiusContext = createContext<RadiusStore | undefined>(undefined);

/** ONE CHOICE FOR BOTH THEMES: a brand's shape does not change when the lights go out. */
export function RadiusProvider({ children }: { readonly children: ReactNode }) {
  const [radius, setRadius] = useState<Radius>('medium');
  const value = useMemo(() => ({ radius, setRadius }), [radius]);

  return (
    <RadiusContext.Provider value={value}>{children}</RadiusContext.Provider>
  );
}

export function useRadius(): RadiusStore {
  const value = useContext(RadiusContext);
  if (!value) {
    throw new Error('useRadius must be used inside a RadiusProvider.');
  }
  return value;
}
