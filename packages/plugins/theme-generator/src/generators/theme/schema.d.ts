import type { ButtonText, Radius } from '@fmmenchi/theme';

export interface ThemeGeneratorSchema {
  /** Theme name — becomes the `data-theme` attribute value. */
  name: string;
  /** The project the theme belongs to (gets the validate-themes target). */
  project: string;
  /** The brand colour, any CSS colour. Enough for a whole theme. */
  primary?: string;
  secondary?: string;
  accent?: string;
  negative?: string;
  success?: string;
  warning?: string;
  info?: string;
  /** How round the corners are, scaled from the installed tokens. `medium` keeps them. */
  radius?: Radius;
  /** What decides the text on buttons. `wcag`, the default, or `apca`, which is below AA. */
  buttonText?: ButtonText;
  /** The font for text, by name. The app loads the file. */
  font?: string;
  /** The font for headings, when it is not the text's. */
  headingFont?: string;
  /** Open the wizard on the installed tokens, and wait for its theme. */
  gui?: boolean;
  /** A theme file to install. Its `declarations` are written as they are. */
  from?: string;
  /**
   * With colours or `gui`: write only this scheme (both by default). With `from`: which scheme
   * the file is, `light` by default.
   */
  scheme?: 'light' | 'dark';
  /** Directory for the theme files, relative to the project root. */
  directory?: string;
  /** Do not gate this theme: neither the check before writing nor the CI target. */
  skipValidation?: boolean;
  /** Advanced: explicit path to @fmmenchi/tokens' vars.css. */
  tokensPath?: string;
}
