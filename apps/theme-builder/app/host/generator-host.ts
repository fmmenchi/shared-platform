import type { SerializedDeclarations } from '../state/stores/declarations';
import type { Delivery, ThemeHost } from './theme-host';

/** Sent with every call: the server refuses a request without it (ADR-0033 §4). */
export const TOKEN_HEADER = 'x-theme-token';

/**
 * The app served by `nx g @fmmenchi/nx-theme-generator:theme --gui`: the person's
 * INSTALLED tokens, and a generator waiting for the answer.
 */
export function generatorHost(token: string): ThemeHost {
  const headers = { [TOKEN_HEADER]: token };

  return {
    kind: 'generator',
    reference: async () => {
      const response = await fetch('/declarations', { headers });
      if (!response.ok) {
        throw new Error(
          `The generator did not hand over the installed tokens (${response.status}). Is the command still running?`,
        );
      }
      return (await response.json()) as SerializedDeclarations;
    },
    // The name was given on the command line, so the generator already has it.
    deliver: async (_name, themes) => {
      const response = await fetch('/install', {
        method: 'POST',
        headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify(themes),
      });
      // 422 carries the refusal, and the wizard stays open to fix it.
      if (!response.ok && response.status !== 422) {
        throw new Error(`The generator answered ${response.status}.`);
      }
      return (await response.json()) as Delivery;
    },
  };
}
