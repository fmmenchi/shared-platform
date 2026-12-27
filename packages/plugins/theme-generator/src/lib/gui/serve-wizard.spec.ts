import { request } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import type { AppFiles } from './app-files';
import { TOKEN_HEADER } from './guard';
import { serveWizard, type WizardSession } from './serve-wizard';

const file = (body: string) => ({ type: 'text/html', body: Buffer.from(body) });
const files: AppFiles = new Map([
  ['/index.html', file('the wizard')],
  ['/assets/app.js', file('its code')],
]);
const declarations = { light: [['--fm-a', '1']], tokensVersion: '1.0.0' };

let stop: (() => Promise<void>) | undefined;
afterEach(() => stop?.());

async function open(accept = (body: unknown) => body) {
  const session: WizardSession<unknown> = await serveWizard({
    files,
    declarations,
    accept,
  });
  const { origin, searchParams } = new URL(session.url);
  const headers = { [TOKEN_HEADER]: searchParams.get('t') as string };
  let answered = false;
  void session.answer.then(() => (answered = true));

  const install = (body: string, given: Record<string, string> = headers) =>
    fetch(`${origin}/install`, { method: 'POST', headers: given, body });

  // A server left listening would keep the test process alive.
  stop = async () => {
    if (!answered) await install('"over"').catch(() => undefined);
  };
  return { ...session, origin, headers, install, isAnswered: () => answered };
}

/** `fetch` will not let a caller choose the `Host`. */
const statusWithHost = (origin: string, host: string) =>
  new Promise<number | undefined>((resolve, reject) => {
    request(origin, { headers: { host } }, (response) => {
      response.resume();
      resolve(response.statusCode);
    })
      .on('error', reject)
      .end();
  });

describe('the wizard’s server', () => {
  it('serves the app, and its first page for every step', async () => {
    const { origin } = await open();
    const text = async (path: string) => (await fetch(origin + path)).text();

    expect(await text('/assets/app.js')).toBe('its code');
    expect(await text('/steps/palette?preview=1')).toBe('the wizard');
  });

  it('hands the installed reference to who has the token, and to nobody else', async () => {
    const { origin, headers } = await open();

    expect((await fetch(`${origin}/declarations`)).status).toBe(403);
    const allowed = await fetch(`${origin}/declarations`, { headers });
    expect(await allowed.json()).toEqual(declarations);
  });

  it('REFUSES a theme from a page that does not have the token', async () => {
    // Any page open in the same browser can reach 127.0.0.1.
    const { install, isAnswered } = await open();

    expect((await install('{}', {})).status).toBe(403);
    expect((await install('{}', { [TOKEN_HEADER]: 'guess' })).status).toBe(403);
    expect(isAnswered()).toBe(false);
  });

  it('refuses a name rebound to this address', async () => {
    const { origin } = await open();

    expect(await statusWithHost(origin, 'evil.example')).toBe(403);
  });

  it('keeps the wizard open on a refusal, and closes on the theme it takes', async () => {
    const { origin, install, answer, isAnswered } = await open((body) => {
      if (body === 'bad') throw new Error('primary: 2.1:1');
      return body;
    });

    const refused = await install('"bad"');
    expect(refused.status).toBe(422);
    expect(await refused.json()).toEqual({
      status: 'refused',
      problems: ['primary: 2.1:1'],
    });
    expect(isAnswered()).toBe(false);

    const taken = await install('"good"');
    expect(await taken.json()).toEqual({ status: 'delivered' });
    expect(await answer).toBe('good');
    await expect(fetch(origin)).rejects.toThrow();
  });

  it('refuses a body that is not JSON instead of falling over', async () => {
    const { install } = await open();

    expect((await install('{')).status).toBe(422);
  });
});
