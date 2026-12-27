// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TOKEN_HEADER } from '../app/host/generator-host';
import type { ThemePair } from '../app/host/theme-host';

/**
 * WHO THE WIZARD IS RUNNING FOR (ADR-0033 §3): one app, two hosts, decided by a token
 * the generator puts in the address. The modules are re-imported per test because the
 * decision is made once per page.
 */
const load = () => import('../app/host/current-host');
const respond = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });
const themes = { light: {}, dark: {} } as unknown as ThemePair;

beforeEach(() => vi.resetModules());
afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

describe('the host', () => {
  it('is standalone with no token, on the tokens the app was built with', async () => {
    const { claimHostToken, currentHost } = await load();
    claimHostToken();

    const bundled = { light: [], dark: [], tokensVersion: '1.2.3' };
    expect(currentHost().kind).toBe('standalone');
    expect(await currentHost().reference(async () => bundled)).toBe(bundled);
  });

  it('takes the token OUT of the address, and keeps the rest of the query', async () => {
    window.history.replaceState(null, '', '/steps/roles?preview=1&t=secret');
    const { claimHostToken, currentHost } = await load();
    claimHostToken();

    expect(window.location.search).toBe('?preview=1');
    expect(currentHost().kind).toBe('generator');
  });

  it('is still the generator after a reload', async () => {
    window.history.replaceState(null, '', '/?t=secret');
    (await load()).claimHostToken();

    vi.resetModules();
    const { claimHostToken, currentHost } = await load();
    claimHostToken();
    expect(currentHost().kind).toBe('generator');
  });
});

describe('the generator as host', () => {
  const hosted = async (response: Response) => {
    const fetch = vi.fn().mockResolvedValue(response);
    vi.stubGlobal('fetch', fetch);
    const { generatorHost } = await import('../app/host/generator-host');
    return { fetch, host: generatorHost('secret') };
  };

  it('reads the INSTALLED tokens and never the bundled ones', async () => {
    const installed = { light: [], dark: [], tokensVersion: '9.9.9' };
    const { fetch, host } = await hosted(respond(200, installed));
    const bundled = vi.fn();

    expect(await host.reference(bundled)).toEqual(installed);
    expect(bundled).not.toHaveBeenCalled();
    expect(fetch.mock.calls[0]?.[1].headers[TOKEN_HEADER]).toBe('secret');
  });

  it('brings a refusal back, so the wizard can stay open on it', async () => {
    const refusal = { status: 'refused', problems: ['primary: 2.1:1'] };
    const { host } = await hosted(respond(422, refusal));

    expect(await host.deliver('', themes)).toEqual(refusal);
  });

  it('throws when the generator is gone rather than claiming delivery', async () => {
    const { host } = await hosted(respond(500, {}));

    await expect(host.deliver('', themes)).rejects.toThrow('500');
  });
});
