import type { ThemeGeneratorSchema } from './schema';

export type Scheme = 'light' | 'dark';

/** The themes one command writes, under the names they get. */
export interface SchemeToWrite {
  readonly scheme: Scheme;
  readonly name: string;
}

/**
 * Light and dark together, as `<name>` and `<name>-dark`, because somebody making a
 * theme expects a whole one. `--scheme` narrows it to one, under the plain name.
 */
export function schemesOf({
  name,
  scheme,
}: Pick<ThemeGeneratorSchema, 'name' | 'scheme'>): readonly SchemeToWrite[] {
  if (scheme) return [{ scheme, name }];
  return [
    { scheme: 'light', name },
    { scheme: 'dark', name: `${name}-dark` },
  ];
}
