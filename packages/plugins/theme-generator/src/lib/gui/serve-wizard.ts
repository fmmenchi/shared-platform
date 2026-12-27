import { randomBytes } from 'node:crypto';
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AppFile, AppFiles } from './app-files';
import { isAddressedHere, isTheWizard } from './guard';
import { readJson } from './read-json';

export interface WizardSession<Answer> {
  /** With the one-time token in it: only who has this address may answer. */
  readonly url: string;
  /** Settles when the wizard hands over something `accept` takes. */
  readonly answer: Promise<Answer>;
}

export interface WizardOptions<Answer> {
  readonly files: AppFiles;
  /** What `GET /declarations` returns: the reference the person has installed. */
  readonly declarations: unknown;
  /** Throws to refuse: the message goes to the wizard, which stays open. */
  readonly accept: (body: unknown) => Answer;
}

function send(response: ServerResponse, status: number, body: unknown): void {
  response
    .writeHead(status, {
      'content-type': 'application/json',
      'cache-control': 'no-store',
    })
    .end(JSON.stringify(body));
}

function sendFile(response: ServerResponse, { type, body }: AppFile): void {
  response
    .writeHead(200, {
      'content-type': type,
      'cache-control': 'no-store',
      // The address holds the token, so it must not travel in a `Referer`.
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    })
    .end(body);
}

/** Serve the wizard on this machine alone, until it has answered once. */
export async function serveWizard<Answer>({
  files,
  declarations,
  accept,
}: WizardOptions<Answer>): Promise<WizardSession<Answer>> {
  const token = randomBytes(32).toString('base64url');
  const index = files.get('/index.html') as AppFile;
  let settle: (accepted: Answer) => void;
  const answer = new Promise<Answer>((resolve) => (settle = resolve));

  let authority = '';

  const install = async (
    request: IncomingMessage,
    response: ServerResponse,
  ) => {
    let accepted: Answer;
    try {
      accepted = accept(await readJson(request));
    } catch (error) {
      const problems = [(error as Error).message];
      return send(response, 422, { status: 'refused', problems });
    }

    // Closed once the page HAS its answer: it is the last thing the page asks for.
    response.once('close', () => {
      server.close(() => settle(accepted));
      server.closeAllConnections();
    });
    send(response, 200, { status: 'delivered' });
  };

  const server = createServer((request, response) => {
    if (!isAddressedHere(request, authority)) return send(response, 403, {});

    const { pathname } = new URL(request.url ?? '/', `http://${authority}`);
    const route = `${request.method} ${pathname}`;

    if (route === 'GET /declarations' || route === 'POST /install') {
      if (!isTheWizard(request, token)) return send(response, 403, {});
      if (route === 'POST /install') return void install(request, response);
      return send(response, 200, declarations);
    }

    if (request.method !== 'GET') return send(response, 405, {});
    // Any other address is a step of the wizard, which routes in the browser.
    return sendFile(response, files.get(pathname) ?? index);
  });

  await new Promise<void>((listening, failed) => {
    server.once('error', failed).listen(0, '127.0.0.1', listening);
  });
  authority = `127.0.0.1:${(server.address() as AddressInfo).port}`;

  return { url: `http://${authority}/?t=${token}`, answer };
}
