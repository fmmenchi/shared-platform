import { errorNotification } from '../notification.js';
import type { Notification } from '../notification.types.js';
import { notify } from '../notify.js';
import type { Transport } from '../transport.types.js';
import { cap, describeError } from './describe-error.js';
import type {
  CapDrop,
  DescribedError,
  ErrorReporter,
  ErrorReporterOptions,
  ReportContext,
  ReportOutcome,
  ReporterLogger,
} from './error-reporter.types.js';
import { fingerprintOf } from './fingerprint.js';
import { createThrottle } from './throttle.js';

const HOUR = 60 * 60 * 1000;
const MAX_HEADLINE = 200;
const MAX_FIELDS = 20;
const MAX_FIELD_VALUE = 300;
const PREFIX = '@fmmenchi/notify';

/** `14:03` — UTC, said so where it is shown: a server has no business guessing a timezone. */
const clock = (ms: number): string => new Date(ms).toISOString().slice(11, 16);

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();

/**
 * The options, checked once, at startup. A reporter that is misconfigured fails loudly where it
 * is created — the one place a throw is a deploy-time error and not a second failure at runtime.
 */
function validate(options: ErrorReporterOptions): {
  transports: Transport[];
  windowMs: number;
  maxPerHour: number;
  timeoutMs: number;
} {
  const transports = Array.isArray(options.transport)
    ? options.transport
    : [options.transport];
  const fail = (what: string): never => {
    throw new TypeError(`${PREFIX}: errorReporter() needs ${what}.`);
  };
  if (
    transports.length === 0 ||
    transports.some((t) => typeof t?.send !== 'function')
  ) {
    fail('at least one transport');
  }
  if (typeof options.appName !== 'string' || options.appName.trim() === '') {
    fail('an appName');
  }
  if (typeof options.url !== 'string' || options.url.trim() === '') {
    fail('a url for the action button');
  }
  const windowMs = options.windowMs ?? HOUR;
  const maxPerHour = options.maxPerHour ?? 20;
  const timeoutMs = options.timeoutMs ?? 3000;
  if (!(windowMs > 0) || !Number.isFinite(windowMs))
    fail('a positive windowMs');
  if (!Number.isInteger(maxPerHour) || maxPerHour < 1) {
    fail('a maxPerHour of at least 1');
  }
  if (!(timeoutMs > 0) || !Number.isFinite(timeoutMs))
    fail('a positive timeoutMs');
  return { transports, windowMs, maxPerHour, timeoutMs };
}

/**
 * Every string of a built notification through `redact`. Applied to the FINISHED notification,
 * not to its ingredients, so a field added to the layout later cannot slip past it.
 */
function redactNotification(
  notification: Notification,
  redact: (text: string) => string,
): Notification {
  const r = (text: string): string => {
    const out = redact(text);
    if (typeof out !== 'string') {
      throw new TypeError('redact() returned something that is not a string');
    }
    return out;
  };
  return {
    ...notification,
    text: r(notification.text),
    title: r(notification.title),
    ...(notification.body === undefined ? {} : { body: r(notification.body) }),
    ...(notification.actions
      ? {
          actions: notification.actions.map((a) => ({
            label: r(a.label),
            url: r(a.url),
          })),
        }
      : {}),
  };
}

function reportBody(
  error: DescribedError,
  fields: Record<string, string> | undefined,
  suppressed: number,
  since: number | undefined,
): string {
  const lines: string[] = [];
  if (suppressed > 0 && since !== undefined) {
    lines.push(`_+${suppressed} since ${clock(since)} UTC_`, '');
  }
  lines.push(`**${error.name}:** ${error.message || '_(no message)_'}`);
  if (error.causes.length > 0) {
    lines.push(`**Caused by:** ${error.causes.join(' → ')}`);
  }

  const entries = Object.entries(fields ?? {}).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string',
  );
  if (entries.length > 0) {
    lines.push('', '**Fields**');
    for (const [key, value] of entries.slice(0, MAX_FIELDS)) {
      lines.push(
        `- **${oneLine(key)}:** ${cap(oneLine(value), MAX_FIELD_VALUE)}`,
      );
    }
    if (entries.length > MAX_FIELDS) {
      lines.push(`_+${entries.length - MAX_FIELDS} more fields_`);
    }
  }

  if (error.stack) lines.push('', '```', error.stack, '```');
  return lines.join('\n');
}

function capSummary(
  appName: string,
  url: string,
  actionLabel: string,
  drop: CapDrop,
  maxPerHour: number,
): Notification {
  const reports = drop.count === 1 ? 'report' : 'reports';
  return errorNotification(
    appName,
    `${drop.count} error ${reports} dropped by the hourly cap`,
    url,
    {
      body:
        `Between ${clock(drop.hourStart)} and ${clock(drop.hourStart + HOUR)} UTC, ` +
        `${drop.count} more error ${reports} arrived after the cap of ${maxPerHour} per hour was ` +
        'reached. They were not sent, and what they were is not kept: look at the logs.',
      actionLabel,
    },
  );
}

/**
 * Sends and stops waiting at `timeoutMs`. A `Transport` takes no abort signal, so a slow send
 * is ABANDONED, not cancelled: it may still land later. Its eventual rejection is already
 * handled (the race holds it), so a late failure is never an unhandled rejection.
 */
async function sendWithin(
  transports: Transport[],
  notification: Notification,
  timeoutMs: number,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`no answer within ${timeoutMs} ms`)),
      timeoutMs,
    );
  });
  try {
    await Promise.race([notify(transports, notification), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Builds the reporter an app calls from its error boundary, request handler or job runner:
 * `report(error, { where })` turns whatever was thrown into one error notification, throttled
 * and redacted, and answers what it did.
 *
 * The reporter owns the generic part — what is safe to read from a thrown value, how often the
 * same failure may speak, how long a request may wait for its alert. What counts as private in
 * a given app does not live here: that is the `redact` the app passes in.
 *
 * State (windows, counters) is in memory, per process; a restart starts it over.
 */
export function errorReporter(options: ErrorReporterOptions): ErrorReporter {
  const { transports, windowMs, maxPerHour, timeoutMs } = validate(options);
  const { appName, includeStack = false } = options;
  const actionLabel = options.actionLabel ?? 'Open';
  const redact = options.redact ?? ((text: string) => text);
  const logger: ReporterLogger =
    options.logger ?? ((message) => console.error(message));
  const now = options.now ?? Date.now;
  const throttle = createThrottle({ windowMs, maxPerHour });

  /** The reporter's own line. Redacted when possible; never allowed to throw. */
  const log = (message: string): void => {
    // The line itself may carry the data `redact` exists for, so when it cannot run the line
    // is replaced, not printed.
    const withheld = `${PREFIX}: redact() failed on a log line of ${appName}; the line is withheld.`;
    let safe: string;
    try {
      safe = redact(message);
      if (typeof safe !== 'string') safe = withheld;
    } catch {
      safe = withheld;
    }
    try {
      logger(safe);
    } catch {
      // A logger that throws has nowhere left to report to.
    }
  };

  /** Redacts, sends, and turns every failure into an answer. */
  const deliver = async (
    built: Notification,
    what: string,
  ): Promise<'sent' | 'failed'> => {
    let notification: Notification;
    try {
      notification = redactNotification(built, redact);
    } catch {
      // Fail CLOSED: a redactor that cannot run means the content is unknown, and an
      // unredacted report is the one outcome worse than no report.
      log(
        `${PREFIX}: redact() failed, so ${what} from ${appName} was NOT sent.`,
      );
      return 'failed';
    }
    try {
      await sendWithin(transports, notification, timeoutMs);
      return 'sent';
    } catch (error) {
      const reason = describeError(error).message;
      log(`${PREFIX}: ${what} from ${appName} was not delivered: ${reason}`);
      return 'failed';
    }
  };

  return async (error, context) => {
    try {
      const ctx: Partial<ReportContext> =
        typeof context === 'object' && context !== null ? context : {};
      const where =
        typeof ctx.where === 'string' && ctx.where.trim() !== ''
          ? oneLine(ctx.where)
          : '(unknown)';
      const url =
        typeof ctx.url === 'string' && ctx.url.trim() !== ''
          ? ctx.url
          : options.url;
      const described = describeError(error, { includeStack });
      const fingerprint =
        typeof ctx.fingerprint === 'string' && ctx.fingerprint !== ''
          ? ctx.fingerprint
          : fingerprintOf(where, described);

      // Decided before the first await: concurrent reports of one error see each other.
      const decision = throttle.decide(fingerprint, now());

      const summary = decision.capDropped
        ? deliver(
            capSummary(
              appName,
              options.url,
              actionLabel,
              decision.capDropped,
              maxPerHour,
            ),
            'the hourly-cap summary',
          )
        : undefined;

      let outcome: ReportOutcome = 'suppressed';
      if (decision.send) {
        const headline = cap(
          oneLine(`${where}: ${described.name}: ${described.message}`),
          MAX_HEADLINE,
        );
        outcome = await deliver(
          errorNotification(appName, headline, url, {
            body: reportBody(
              described,
              ctx.fields,
              decision.suppressed,
              decision.since,
            ),
            actionLabel,
          }),
          'an error report',
        );
      }
      // The summary is awaited too, so the caller's timeout covers it; its failure is logged
      // by `deliver` and does not change what happened to THIS error.
      await summary;
      return outcome;
    } catch (unexpected) {
      log(
        `${PREFIX}: the error reporter of ${appName} failed: ${describeError(unexpected).message}`,
      );
      return 'failed';
    }
  };
}
