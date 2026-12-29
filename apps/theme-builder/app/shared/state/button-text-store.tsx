import type { ButtonText } from '@fmmenchi/theme';
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface ButtonTextStore {
  readonly buttonText: ButtonText;
  readonly setButtonText: (rule: ButtonText) => void;
}

const ButtonTextContext = createContext<ButtonTextStore | undefined>(undefined);

/** ONE RULE FOR BOTH THEMES: a button whose text changes with the lights reads as two. */
export function ButtonTextProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const [buttonText, setButtonText] = useState<ButtonText>('wcag');
  const value = useMemo(() => ({ buttonText, setButtonText }), [buttonText]);

  return (
    <ButtonTextContext.Provider value={value}>
      {children}
    </ButtonTextContext.Provider>
  );
}

export function useButtonText(): ButtonTextStore {
  const value = useContext(ButtonTextContext);
  if (!value) {
    throw new Error('useButtonText must be used inside a ButtonTextProvider.');
  }
  return value;
}
