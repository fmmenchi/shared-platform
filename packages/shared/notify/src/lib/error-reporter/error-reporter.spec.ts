import type { Notification } from '../notification.types.js';
import type { Transport } from '../transport.types.js';
import { errorReporter } from './error-reporter.js';
import type { ErrorReporterOptions } from './error-reporter.types.js';

const HOUR = 60 * 60 * 1000;
const T0 = Date.UTC(2026, 11, 14, 14, 3, 0);

/** A transport that keeps what it was given — no network. */
function fakeTransport(
  behaviour: 'ok' | 'reject' | 'throw' | 'hang' = 'ok',
): Transport & { sent: Notification[] } {
  const sent: Notification[] = [];
  return {
    sent,
    send(notification) {
      if (behaviour === 'throw') throw new Error('sync explosion');
      sent.push(notification);
      if (behaviour === 'reject')
        return Promise.reject(
          new Error('Slack refused the message: invalid_auth'),
        );
      if (behaviour === 'hang') return new Promise<void>(() => undefined);
      return Promise.resolve();
    },
  };
}

function setup(overrides: Partial<ErrorReporterOptions> = {}) {
  let clock = T0;
  const transport = fakeTransport();
  const logs: string[] = [];
  const report = errorReporter({
    transport,
    appName: 'andes-routes',
    url: 'https://logs.example/app',
    logger: (line) => logs.push(line),
    now: () => clock,
    ...overrides,
  });
  return {
    report,
    transport,
    logs,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

const allText = (n: Notification): string =>
  [
    n.text,
    n.title,
    n.body ?? '',
    ...(n.actions ?? []).flatMap((a) => [a.label, a.url]),
  ].join('\n');

describe('errorReporter — what goes out', () => {
  it('sends one error notification with where, the error and the fields', async () => {
    const { report, transport } = setup();
    const outcome = await report(new TypeError('cannot read total'), {
      where: 'action routes/admin/reservations.$id',
      fields: { reservation: 'R-1042' },
    });

    expect(outcome).toBe('sent');
    const [n] = transport.sent;
    expect(n.kind).toBe('error');
    expect(n.title).toBe(
      'andes-routes — action routes/admin/reservations.$id: TypeError: cannot read total',
    );
    expect(n.body).toContain('**TypeError:** cannot read total');
    expect(n.body).toContain('- **reservation:** R-1042');
    expect(n.actions).toEqual([
      { label: 'Open', url: 'https://logs.example/app' },
    ]);
  });

  it('lets the context override the link, and the options the label', async () => {
    const { report, transport } = setup({ actionLabel: 'See the logs' });
    await report(new Error('x'), { where: 'loader', url: 'https://admin/r/1' });
    expect(transport.sent[0].actions).toEqual([
      { label: 'See the logs', url: 'https://admin/r/1' },
    ]);
  });

  it('carries the cause chain by name, and the stack only when asked', async () => {
    const plain = setup();
    const error = new Error('save failed', { cause: new RangeError('deep') });
    await plain.report(error, { where: 'job' });
    expect(plain.transport.sent[0].body).toContain('**Caused by:** RangeError');
    expect(plain.transport.sent[0].body).not.toContain('```');

    const withStack = setup({ includeStack: true });
    await withStack.report(error, { where: 'job' });
    expect(withStack.transport.sent[0].body).toContain(
      '```\nError: save failed',
    );
  });

  it('describes a thrown non-Error without serialising it', async () => {
    const { report, transport } = setup();
    expect(await report({ secret: 'hunter2' }, { where: 'loader' })).toBe(
      'sent',
    );
    expect(allText(transport.sent[0])).not.toContain('hunter2');
    expect(transport.sent[0].title).toContain('NonError: object Object');
  });

  it('caps the fields: values, and how many', async () => {
    const { report, transport } = setup();
    const fields = Object.fromEntries(
      Array.from({ length: 25 }, (_, i) => [
        `f${i}`,
        i === 0 ? 'v'.repeat(5000) : 'v',
      ]),
    );
    await report(new Error('x'), { where: 'w', fields });
    const body = transport.sent[0].body ?? '';
    expect(body).toContain('_+5 more fields_');
    expect(body).toContain('… (+4700 chars)');
  });
});

describe('errorReporter — redaction', () => {
  const redact = (text: string) =>
    text.replace(/[\w.]+@[\w.]+/g, '[email]').replace(/R-\d+/g, '[ref]');

  it('applies to title, fallback text, body, fields and the action', async () => {
    const { report, transport } = setup({ redact });
    await report(new Error('no seat for ada@example.com on R-1042'), {
      where: 'action book R-1042',
      fields: { 'guest ada@example.com': 'booking R-77 by ada@example.com' },
      url: 'https://admin/reservations/R-1042',
    });
    const out = allText(transport.sent[0]);
    expect(out).not.toMatch(/ada@example\.com|R-\d+/);
    expect(out).toContain('[email]');
    expect(transport.sent[0].actions?.[0].url).toBe(
      'https://admin/reservations/[ref]',
    );
  });

  it('fails CLOSED: a redactor that throws means nothing is sent', async () => {
    const { report, transport, logs } = setup({
      redact: () => {
        throw new Error('regex blew up');
      },
    });
    expect(
      await report(new Error('secret ada@example.com'), { where: 'w' }),
    ).toBe('failed');
    expect(transport.sent).toHaveLength(0);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toContain('redact() failed');
    expect(logs[0]).not.toContain('ada@example.com');
  });

  it('fails closed too when the redactor returns something that is not a string', async () => {
    const { report, transport } = setup({
      redact: (() => undefined) as unknown as (t: string) => string,
    });
    expect(await report(new Error('x'), { where: 'w' })).toBe('failed');
    expect(transport.sent).toHaveLength(0);
  });

  it('redacts its own log lines', async () => {
    const transport = fakeTransport('reject');
    const { report, logs } = setup({
      transport,
      appName: 'app-R-9',
      redact,
    });
    await report(new Error('x'), { where: 'w' });
    expect(logs[0]).toContain('app-[ref]');
  });
});

describe('errorReporter — throttling', () => {
  it('sends the same error once per window, then says how many were suppressed', async () => {
    const { report, transport, advance } = setup();
    expect(await report(new Error('row 1 missing'), { where: 'w' })).toBe(
      'sent',
    );
    for (let i = 2; i < 14; i++) {
      advance(60_000);
      expect(await report(new Error(`row ${i} missing`), { where: 'w' })).toBe(
        'suppressed',
      );
    }
    advance(HOUR);
    expect(await report(new Error('row 99 missing'), { where: 'w' })).toBe(
      'sent',
    );

    expect(transport.sent).toHaveLength(2);
    expect(transport.sent[1].body).toMatch(/^_\+12 since 14:03 UTC_/);
  });

  it('an explicit fingerprint groups what the default would split', async () => {
    const { report, transport } = setup();
    await report(new Error('timeout talking to A'), {
      where: 'w',
      fingerprint: 'upstream',
    });
    await report(new Error('connection reset by B'), {
      where: 'w',
      fingerprint: 'upstream',
    });
    expect(transport.sent).toHaveLength(1);
  });

  it('decides before awaiting: concurrent reports of one error send once', async () => {
    const { report, transport } = setup();
    const outcomes = await Promise.all(
      Array.from({ length: 5 }, () =>
        report(new Error('same'), { where: 'w' }),
      ),
    );
    expect(outcomes.filter((o) => o === 'sent')).toHaveLength(1);
    expect(transport.sent).toHaveLength(1);
  });

  it('caps distinct errors per hour and reports the drop once when the hour turns', async () => {
    const { report, transport, advance } = setup({ maxPerHour: 2 });
    for (let i = 0; i < 6; i++) {
      await report(new Error(`kind ${'abcdef'[i]}`), { where: `w${i}` });
    }
    expect(transport.sent).toHaveLength(2);

    advance(HOUR);
    expect(await report(new Error('fresh'), { where: 'next' })).toBe('sent');
    const titles = transport.sent.slice(2).map((n) => n.title);
    expect(titles).toContain(
      'andes-routes — 4 error reports dropped by the hourly cap',
    );
    const summary = transport.sent.find((n) => n.title.includes('hourly cap'));
    expect(summary?.body).toContain('Between 14:00 and 15:00 UTC');

    await report(new Error('another'), { where: 'other' });
    expect(
      transport.sent.filter((n) => n.title.includes('hourly cap')),
    ).toHaveLength(1);
  });
});

describe('errorReporter — never throws, never hangs', () => {
  it('a transport that rejects is "failed", logged once', async () => {
    const { report, logs } = setup({ transport: fakeTransport('reject') });
    expect(await report(new Error('x'), { where: 'w' })).toBe('failed');
    expect(logs).toEqual([
      '@fmmenchi/notify: an error report from andes-routes was not delivered: Slack refused the message: invalid_auth',
    ]);
  });

  it('a transport that throws synchronously is "failed" too', async () => {
    const { report } = setup({ transport: fakeTransport('throw') });
    await expect(report(new Error('x'), { where: 'w' })).resolves.toBe(
      'failed',
    );
  });

  it('a transport that never answers is abandoned at timeoutMs', async () => {
    const { report, logs } = setup({
      transport: fakeTransport('hang'),
      timeoutMs: 20,
    });
    const started = Date.now();
    expect(await report(new Error('x'), { where: 'w' })).toBe('failed');
    expect(Date.now() - started).toBeLessThan(1000);
    expect(logs[0]).toContain('no answer within 20 ms');
  });

  it('a send that fails AFTER the timeout is not an unhandled rejection', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    try {
      const late: Transport = {
        send: () =>
          new Promise<void>((_, reject) =>
            setTimeout(() => reject(new Error('late')), 30),
          ),
      };
      const { report } = setup({ transport: late, timeoutMs: 5 });
      expect(await report(new Error('x'), { where: 'w' })).toBe('failed');
      await new Promise((resolve) => setTimeout(resolve, 60));
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('one failing transport among several makes the outcome "failed"', async () => {
    const ok = fakeTransport();
    const { report } = setup({ transport: [ok, fakeTransport('reject')] });
    expect(await report(new Error('x'), { where: 'w' })).toBe('failed');
    expect(ok.sent).toHaveLength(1);
  });

  it('survives a broken clock, a throwing logger, and a missing context', async () => {
    const { report } = setup({
      now: () => {
        throw new Error('clock');
      },
      logger: () => {
        throw new Error('logger');
      },
    });
    await expect(report(new Error('x'), { where: 'w' })).resolves.toBe(
      'failed',
    );

    const plain = setup();
    await expect(
      plain.report(new Error('x'), undefined as unknown as { where: string }),
    ).resolves.toBe('sent');
    expect(plain.transport.sent[0].title).toContain('(unknown)');
  });
});

describe('errorReporter — configuration', () => {
  it.each([
    ['no transport', { transport: [] }],
    ['no appName', { appName: ' ' }],
    ['no url', { url: '' }],
    ['a zero window', { windowMs: 0 }],
    ['a fractional cap', { maxPerHour: 1.5 }],
    ['a negative timeout', { timeoutMs: -1 }],
  ])('throws at creation for %s — loud at startup, silent never', (_, bad) => {
    expect(() =>
      errorReporter({
        transport: fakeTransport(),
        appName: 'a',
        url: 'https://x',
        ...(bad as Partial<ErrorReporterOptions>),
      }),
    ).toThrow(TypeError);
  });
});
