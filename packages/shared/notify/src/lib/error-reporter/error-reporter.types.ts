import type { Transport } from '../transport.types.js';

/** What `report()` did with one error. It never throws instead of answering. */
export type ReportOutcome = 'sent' | 'suppressed' | 'failed';

/**
 * The function `errorReporter()` returns. Never throws, never waits past `timeoutMs`: the
 * request that failed must not fail twice, nor hang, because the alert about it did.
 */
export type ErrorReporter = (
  error: unknown,
  context: ReportContext,
) => Promise<ReportOutcome>;

/** Where a reporter's own failures go: a transport that refused, a redactor that threw. */
export type ReporterLogger = (message: string) => void;

/** How an app wires its reporter. Validated once, when the reporter is created. */
export interface ErrorReporterOptions {
  /** Where reports go. Several transports fan out; any one failing makes the outcome `failed`. */
  transport: Transport | Transport[];
  /** Names the app in every report, so one channel can carry many. */
  appName: string;
  /** The action link: logs, an admin page, the deployment. `ReportContext.url` overrides it. */
  url: string;
  /** The button's label. Defaults to `Open`. */
  actionLabel?: string;
  /**
   * Applied to EVERY string that leaves — title, fallback text, body, the action's label and
   * link — after the notification is built, so no field can be forgotten. It also sees the
   * reporter's own log lines. It must leave a URL it has nothing to remove from intact, or the
   * button breaks. If it throws, nothing is sent: an unredacted report is never the fallback.
   */
  redact?: (text: string) => string;
  /** One report per fingerprint per window. Defaults to one hour. */
  windowMs?: number;
  /** Reports sent per clock hour (UTC), all fingerprints together. Defaults to 20. */
  maxPerHour?: number;
  /** How long `report()` waits for the transports. Defaults to 3000 ms. */
  timeoutMs?: number;
  /** Adds the stack (capped, and redacted like everything else). Off by default. */
  includeStack?: boolean;
  /** Defaults to `console.error`. */
  logger?: ReporterLogger;
  /** The clock, in ms since the epoch. Defaults to `Date.now`; tests pass their own. */
  now?: () => number;
}

/** What the caller knows about one failure. */
export interface ReportContext {
  /** Where it happened, e.g. `action routes/admin/reservations.$id`. Part of the fingerprint. */
  where: string;
  /**
   * Replaces the computed fingerprint, for errors the caller knows are "the same" when their
   * messages are not — or different when they are.
   */
  fingerprint?: string;
  /** Extra lines for the report. Meant to be safe already; redacted all the same. */
  fields?: Record<string, string>;
  /** Overrides the reporter's `url` for this report only. */
  url?: string;
}

/**
 * A thrown value reduced to what may leave the process: a name, a capped message, the names of
 * its causes and — only when asked — a capped stack. Never the value's own properties.
 */
export interface DescribedError {
  name: string;
  message: string;
  /** Names along the `cause` chain, nearest first. */
  causes: string[];
  stack?: string;
}

/** The decision the throttle takes for one report, before anything is sent. */
export type ThrottleDecision =
  | {
      send: true;
      /** Reports of this fingerprint swallowed since the last one sent. */
      suppressed: number;
      /** When the last report of this fingerprint was sent; set when `suppressed > 0`. */
      since?: number;
      /** A previous hour's cap drops, to be reported once, now. */
      capDropped?: CapDrop;
    }
  | { send: false; capDropped?: CapDrop };

/** Reports the hourly cap swallowed during one clock hour. */
export interface CapDrop {
  count: number;
  /** Start of that hour, in ms since the epoch. */
  hourStart: number;
}
