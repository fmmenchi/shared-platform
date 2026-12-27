import { UiProvider } from '@fmmenchi/ui';
import {
  useRhfErrors,
  useRhfField,
  useRhfOptionField,
} from '@fmmenchi/ui-form-ports/react-hook-form';
import type { ComponentProps, ReactNode } from 'react';

/**
 * What this app plugs into the design system's ports.
 *
 * ALL THREE FORM HOOKS, because the binding is a set: `optionField` is what a group of
 * controls sharing one name needs, and without it `FormSegmentedControl` throws at
 * render. Taking two of the three is not a smaller binding, it is a broken one.
 *
 * A CONSTANT, so the provider is not handed a different object on every navigation.
 */
const ADAPTERS: ComponentProps<typeof UiProvider>['adapters'] = {
  i18n: { locale: 'en' },
  form: {
    field: useRhfField,
    optionField: useRhfOptionField,
    errors: useRhfErrors,
  },
};

export function UiAdapters({ children }: { readonly children: ReactNode }) {
  return <UiProvider adapters={ADAPTERS}>{children}</UiProvider>;
}
