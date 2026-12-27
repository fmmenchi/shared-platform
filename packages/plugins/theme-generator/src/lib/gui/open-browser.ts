import { spawn } from 'node:child_process';

const OPENERS: Partial<Record<NodeJS.Platform, readonly string[]>> = {
  darwin: ['open'],
  win32: ['cmd', '/c', 'start', ''],
};

/**
 * Best effort: the address is printed too, so a machine with no browser to open is a
 * copy and paste and not a failure. `BROWSER=none` is the usual way to say "don't".
 */
export function openBrowser(url: string): void {
  if (process.env['BROWSER'] === 'none') return;

  const [command, ...args] = OPENERS[process.platform] ?? ['xdg-open'];
  spawn(command as string, [...args, url], { stdio: 'ignore', detached: true })
    .on('error', () => undefined)
    .unref();
}
