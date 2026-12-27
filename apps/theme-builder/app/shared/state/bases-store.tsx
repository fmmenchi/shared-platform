import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { darkBasesOf, type Bases } from '../logic/theme/bases';

interface BasesStore {
  /** What the design system ships, and what `reset` goes back to. */
  readonly reference: Bases;
  readonly bases: Bases;
  /**
   * The dark seven. EDITABLE, not computed on demand: the derivation is a defensible
   * starting point rather than a result, and a brand with a real dark palette has
   * colours of its own. `deriveFromLight` is how a person gets back to the suggestion.
   */
  readonly darkBases: Bases;
  /**
   * The whole set at once, AS IT CHANGES. A per-field write is deliberately NOT
   * here: the seven are one answer, and the caller hands the answer over whole —
   * step one does so on every edit (`sync-colours-to-store.tsx`), after checking the shape.
   *
   * It used to be written on submit only, and the objection on record was that a
   * store accepting colours as they change "would invite writing an unchecked value
   * into it". That objection was about the SET-level checks — two families nobody
   * could tell apart, a theme these seven cannot make readable — and those still gate
   * the advance to step two, on submit. They never gated the write, because nothing a
   * colour input produces is malformed, and a theme that fails a contrast floor is
   * still a theme: the preview rail exists to show exactly that, while it is being
   * fixed. Committed on submit, the rail could not show a light edit at all, and the
   * dark seven could not follow one, which made "re-derive" look broken against a
   * store the person was not looking at.
   */
  readonly setBases: (bases: Bases) => void;
  /** The dark set at once, for the same reason the light one is written at once. */
  readonly setDarkBases: (bases: Bases) => void;
  /**
   * Re-derive the dark seven from the light seven as they stand now, and go back to
   * FOLLOWING them.
   *
   * The reason this exists is unchanged — a person who typed dark colours must not
   * lose them because they nudged a light one — but "never automatic" was too strong
   * a reading of it, and the export is where that showed. Measured: change the light
   * primary to `#1f5fa8` and hand the pair of files over, and the dark one still
   * carried `oklch(0.75 0.1015 254.87)`, the derivation of the REFERENCE blue, not
   * `oklch(0.75 0.1107 254.58)`, the derivation of the brand. Half the handoff was
   * the design system's own colours, silently.
   *
   * So the dark seven FOLLOW the light seven until somebody edits one of them, and
   * stop the moment they do — which is the whole of what the old rule was protecting.
   * Untouched, there is no work to lose; touched, nothing overwrites it. This action
   * is now how a person goes back to following, and `darkFollowsLight` is how the
   * page says which of the two states it is in, because a value that moves on its own
   * has to be visibly explained.
   */
  readonly deriveFromLight: () => void;
  /**
   * Whether the dark seven are still the derivation of the light seven, moving with
   * them — false once anybody has typed one.
   */
  readonly darkFollowsLight: boolean;
  /** Take these light seven and derive the dark ones: no hand edit survives. */
  readonly startFrom: (light: Bases) => void;
  /** `startFrom` the reference. */
  readonly reset: () => void;
}

const BasesContext = createContext<BasesStore | undefined>(undefined);

export function BasesProvider({
  reference,
  children,
}: {
  readonly reference: Bases;
  readonly children: ReactNode;
}) {
  const [bases, setBases] = useState<Bases>(reference);
  const [darkBases, setDarkBases] = useState<Bases>(() =>
    darkBasesOf(reference),
  );
  // FALSE ONLY ONCE SOMEBODY HAS TYPED A DARK COLOUR. Until then the dark seven are
  // the derivation and nothing else, so following the light seven cannot lose work —
  // and not following them shipped the reference brand's dark theme (see
  // `deriveFromLight`).
  const [darkFollowsLight, setDarkFollowsLight] = useState(true);

  const replace = useCallback(
    (next: Bases) => {
      setBases(next);
      if (darkFollowsLight) setDarkBases(darkBasesOf(next));
    },
    [darkFollowsLight],
  );

  // A HAND EDIT, which is the one thing that stops the following. `deriveFromLight`
  // writes the same state through the setter directly, so re-deriving is not mistaken
  // for typing.
  const replaceDark = useCallback((next: Bases) => {
    setDarkBases(next);
    setDarkFollowsLight(false);
  }, []);

  const deriveFromLight = useCallback(() => {
    setDarkBases(darkBasesOf(bases));
    setDarkFollowsLight(true);
  }, [bases]);

  const startFrom = useCallback((light: Bases) => {
    setBases(light);
    setDarkBases(darkBasesOf(light));
    setDarkFollowsLight(true);
  }, []);

  const reset = useCallback(() => startFrom(reference), [startFrom, reference]);

  const value = useMemo(
    () => ({
      reference,
      bases,
      darkBases,
      setBases: replace,
      setDarkBases: replaceDark,
      deriveFromLight,
      darkFollowsLight,
      startFrom,
      reset,
    }),
    [
      reference,
      bases,
      darkBases,
      replace,
      replaceDark,
      deriveFromLight,
      darkFollowsLight,
      startFrom,
      reset,
    ],
  );

  return (
    <BasesContext.Provider value={value}>{children}</BasesContext.Provider>
  );
}

/** THROWS outside the provider: "no bases" and "not wired" must not look alike. */
export function useBases(): BasesStore {
  const value = useContext(BasesContext);
  if (!value) {
    throw new Error('useBases must be used inside a BasesProvider.');
  }
  return value;
}
