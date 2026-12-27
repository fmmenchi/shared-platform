import type { Ramp } from '@fmmenchi/theme';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { Scheme } from './declarations';
import {
  reshapeRamp,
  shapeOf,
  type RampShape,
} from '../logic/theme/ramp-shape';

type PerScheme<T> = Readonly<Record<Scheme, T>>;

interface RampStore {
  /** The ramps the stylesheet states. */
  readonly reference: PerScheme<Ramp>;
  /** One shape per scheme: the two scales are edited independently. */
  readonly shapes: PerScheme<RampShape>;
  /** The ramps those shapes describe — memoised, since they rebuild on every render. */
  readonly ramps: PerScheme<Ramp>;
  readonly setShape: (scheme: Scheme, shape: RampShape) => void;
}

const RampContext = createContext<RampStore | undefined>(undefined);

export function RampProvider({
  reference,
  children,
}: {
  readonly reference: PerScheme<Ramp>;
  readonly children: ReactNode;
}) {
  const [shapes, setShapes] = useState<PerScheme<RampShape>>(() => ({
    light: shapeOf(reference.light),
    dark: shapeOf(reference.dark),
  }));

  const setShape = useCallback(
    (scheme: Scheme, next: RampShape) =>
      setShapes((current) => ({ ...current, [scheme]: next })),
    [],
  );

  const ramps = useMemo(
    () => ({
      light: reshapeRamp(reference.light, shapes.light),
      dark: reshapeRamp(reference.dark, shapes.dark),
    }),
    [reference, shapes],
  );

  const value = useMemo(
    () => ({ reference, shapes, ramps, setShape }),
    [reference, shapes, ramps, setShape],
  );

  return <RampContext.Provider value={value}>{children}</RampContext.Provider>;
}

/** THROWS outside the provider: "default ramp" and "not wired" must not look alike. */
export function useRamp(): RampStore {
  const value = useContext(RampContext);
  if (!value) {
    throw new Error('useRamp must be used inside a RampProvider.');
  }
  return value;
}
