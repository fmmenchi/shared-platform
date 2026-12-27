import { PALETTE_FAMILIES, type Bases } from '@fmmenchi/theme';
import { createInterface } from 'node:readline/promises';
import type { ThemeGeneratorSchema } from './schema';

const HOW =
  'Say what the theme starts from: --primary="#635bff" for a few colours, ' +
  '--gui for the wizard, or --from=<file> for a theme it exported.';

/** The colours given as flags. Empty when there were none. */
export function pickedFrom(options: ThemeGeneratorSchema): Partial<Bases> {
  return Object.fromEntries(
    PALETTE_FAMILIES.flatMap((family) => {
      const colour = options[family];
      return colour ? [[family, colour]] : [];
    }),
  );
}

/**
 * Ask for the one colour the simple mode needs.
 *
 * ASKED HERE AND NOT WITH `x-prompt`, because Nx prompts for every option left out and
 * would ask for a primary colour under `--from` and `--gui` too. Without a terminal
 * there is nobody to ask, so it says what to pass instead of hanging a pipeline.
 */
export async function askForPrimary(): Promise<Partial<Bases>> {
  if (!process.stdin.isTTY || process.env['CI']) throw new Error(HOW);

  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const primary = (
      await terminal.question('What is your brand colour? (e.g. #635bff) ')
    ).trim();
    if (!primary) throw new Error(HOW);
    return { primary };
  } finally {
    terminal.close();
  }
}
