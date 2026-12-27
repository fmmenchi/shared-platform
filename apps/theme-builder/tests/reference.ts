import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { parseTheme, readRamp } from '@fmmenchi/theme';

import { basesOf, darkBasesOf } from '../app/shared/logic/theme/bases';

/**
 * THE REFERENCE THEME AS THE WIZARD READS IT: from the shipped stylesheets, through the
 * package's own `exports`, dark over light the way a browser cascades them.
 */
const require = createRequire(import.meta.url);
const read = (path: string) =>
  readFileSync(require.resolve(`@fmmenchi/tokens/styles/${path}`), 'utf8');

const vars = read('vars.css');

export const DECLARED = parseTheme(vars);
export const DARK_DECLARED = parseTheme(vars, read('presets/dark.css'));

export const REFERENCE_BASES = basesOf(DECLARED);
export const REFERENCE_DARK_BASES = darkBasesOf(REFERENCE_BASES);

export const REFERENCE_RAMP = readRamp(DECLARED);
export const DARK_REFERENCE_RAMP = readRamp(DARK_DECLARED);
