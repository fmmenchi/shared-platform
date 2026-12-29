/**
 * THE FONTS THE MENU OFFERS, and every one is a package on npm: Fontsource publishes the
 * open-source families of Google Fonts, so a name picked here is a file an app can
 * install and serve itself. The family is named exactly as the package names it, which is
 * what makes the theme's name find the file. The `@fontsource-variable` ones do not:
 * theirs is "Inter Variable".
 */
export const CATALOGUE = [
  'DM Sans',
  'IBM Plex Sans',
  'Inter',
  'Manrope',
  'Montserrat',
  'Nunito Sans',
  'Open Sans',
  'Poppins',
  'Roboto',
  'Source Sans 3',
  'Work Sans',
  'Lora',
  'Merriweather',
  'Playfair Display',
  'Source Serif 4',
] as const;

/** The weights the design system writes with, regular to bold. */
export const WEIGHTS = [400, 500, 600, 700] as const;

/** The package that carries this font, or nothing for one the menu does not know. */
export function packageOf(font: string): string | undefined {
  const wanted = font.trim().toLowerCase();
  const known = CATALOGUE.find((name) => name.toLowerCase() === wanted);
  return known && `@fontsource/${known.toLowerCase().replace(/ /g, '-')}`;
}

/** The same files the package holds, for a preview that has nothing installed. */
export function stylesheetOf(font: string, weight: number): string | undefined {
  const name = packageOf(font);
  return name && `https://cdn.jsdelivr.net/npm/${name}@6/${weight}.css`;
}
