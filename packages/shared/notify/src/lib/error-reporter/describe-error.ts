import type { DescribedError } from './error-reporter.types.js';

/** Longest message kept. A message is a headline, not a payload. */
export const MAX_MESSAGE = 300;
/** Causes followed before the chain is cut — and the guard against a cycle. */
const MAX_CAUSES = 5;
const MAX_STACK_LINES = 15;
const MAX_STACK_CHARS = 2000;

/** Caps a string and SAYS so: a cut is stated, never silent (the changelog rule, again). */
export function cap(text: string, max: number): string {
  return text.length <= max
    ? text
    : `${text.slice(0, max)}… (+${text.length - max} chars)`;
}

/**
 * Reads one property without trusting the object. A thrown value can be anything — a Proxy, an
 * object with a throwing getter — and describing it must not become a second failure.
 */
function read(value: object, key: string): unknown {
  try {
    return (value as Record<string, unknown>)[key];
  } catch {
    return undefined;
  }
}

/** Error-shaped, across realms too: `instanceof Error` fails for an error from another one. */
function isErrorLike(value: unknown): value is object {
  return (
    value instanceof Error ||
    (typeof value === 'object' &&
      value !== null &&
      typeof read(value, 'message') === 'string' &&
      typeof read(value, 'name') === 'string')
  );
}

function nameOf(value: object): string {
  const name = read(value, 'name');
  return typeof name === 'string' && name !== '' ? name : 'Error';
}

/** The constructor's name and nothing else: an object's CONTENTS are exactly what may be private. */
function objectLabel(value: object): string {
  const ctor = read(value, 'constructor');
  const name =
    typeof ctor === 'function' && typeof ctor.name === 'string'
      ? ctor.name
      : '';
  return `object ${name || 'Object'}`;
}

/** A name for anything that can sit in a `cause`, Error or not. */
function causeName(value: unknown): string {
  if (isErrorLike(value)) return nameOf(value);
  if (value === null) return 'null';
  if (typeof value === 'object') return objectLabel(value);
  return typeof value;
}

/** A non-Error thrown value, described without serialising it. */
function describeNonError(value: unknown): DescribedError {
  let message: string;
  if (typeof value === 'string') message = value;
  else if (value === null) message = 'null';
  else if (typeof value === 'object') message = objectLabel(value);
  else if (typeof value === 'function')
    message = `function ${value.name || 'anonymous'}`;
  // number, bigint, boolean, symbol, undefined: their String() is their whole content.
  else message = `${typeof value}: ${String(value)}`;
  return { name: 'NonError', message: cap(message, MAX_MESSAGE), causes: [] };
}

function stackOf(value: object): string | undefined {
  const stack = read(value, 'stack');
  if (typeof stack !== 'string' || stack === '') return undefined;
  const lines = stack.split('\n');
  const kept = lines.slice(0, MAX_STACK_LINES).join('\n');
  const note =
    lines.length > MAX_STACK_LINES
      ? `\n… (+${lines.length - MAX_STACK_LINES} lines)`
      : '';
  return cap(kept, MAX_STACK_CHARS) + note;
}

/**
 * Reduces any thrown value to a name, a capped message and its causes' names.
 *
 * NEVER `JSON.stringify`: an arbitrary object is where the request body, the user record and
 * the token live, and a generic layer cannot know which. What is read is limited to `name`,
 * `message`, `cause` and — only with `includeStack` — `stack`, each through a guard, so a
 * hostile value (a Proxy, a throwing getter, a cycle) is described rather than re-thrown.
 */
export function describeError(
  value: unknown,
  { includeStack = false }: { includeStack?: boolean } = {},
): DescribedError {
  if (!isErrorLike(value)) return describeNonError(value);

  const rawMessage = read(value, 'message');
  const described: DescribedError = {
    name: nameOf(value),
    message: cap(typeof rawMessage === 'string' ? rawMessage : '', MAX_MESSAGE),
    causes: [],
  };

  const seen = new Set<unknown>([value]);
  let cause = read(value, 'cause');
  while (cause !== undefined) {
    if (seen.has(cause)) {
      described.causes.push('(cycle)');
      break;
    }
    if (described.causes.length === MAX_CAUSES) {
      described.causes.push('…');
      break;
    }
    seen.add(cause);
    described.causes.push(causeName(cause));
    cause = isErrorLike(cause) ? read(cause, 'cause') : undefined;
  }

  if (includeStack) {
    const stack = stackOf(value);
    if (stack) described.stack = stack;
  }
  return described;
}
