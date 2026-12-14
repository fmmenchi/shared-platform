import { describeError, MAX_MESSAGE } from './describe-error.js';

describe('describeError', () => {
  it('keeps the name and message of an Error, and no stack unless asked', () => {
    const described = describeError(new TypeError('cannot read x'));
    expect(described).toEqual({
      name: 'TypeError',
      message: 'cannot read x',
      causes: [],
    });
  });

  it('follows the cause chain by NAME only — a cause message can carry the same data', () => {
    class DbError extends Error {
      override name = 'DbError';
    }
    const error = new Error('save failed', {
      cause: new DbError('duplicate key mario@example.com', {
        cause: new RangeError('deep'),
      }),
    });
    const described = describeError(error);
    expect(described.causes).toEqual(['DbError', 'RangeError']);
    expect(JSON.stringify(described)).not.toContain('mario@example.com');
  });

  it('names a non-Error cause by its type, and stops at a cycle', () => {
    const a = new Error('a');
    const b = new Error('b', { cause: a });
    (a as { cause?: unknown }).cause = b;
    expect(describeError(a).causes).toEqual(['Error', '(cycle)']);
    expect(
      describeError(new Error('x', { cause: 'just text' })).causes,
    ).toEqual(['string']);
  });

  it('cuts a very long cause chain and says so', () => {
    let error: Error = new Error('root');
    for (let i = 0; i < 10; i++)
      error = new Error(`level ${i}`, { cause: error });
    const causes = describeError(error).causes;
    expect(causes).toHaveLength(6);
    expect(causes.at(-1)).toBe('…');
  });

  it('caps a huge message and states how much was cut', () => {
    const described = describeError(new Error('x'.repeat(100_000)));
    expect(described.message.length).toBeLessThan(MAX_MESSAGE + 30);
    expect(described.message).toMatch(/… \(\+99700 chars\)$/);
  });

  it('describes a thrown string, number, null and undefined', () => {
    expect(describeError('plain text')).toMatchObject({
      name: 'NonError',
      message: 'plain text',
    });
    expect(describeError(42).message).toBe('number: 42');
    expect(describeError(null).message).toBe('null');
    expect(describeError(undefined).message).toBe('undefined: undefined');
  });

  it('describes a plain object by its constructor and NEVER by its contents', () => {
    class Booking {
      guest = 'Mario Rossi';
      card = '4111 1111 1111 1111';
    }
    const described = describeError(new Booking());
    expect(described).toEqual({
      name: 'NonError',
      message: 'object Booking',
      causes: [],
    });
    expect(describeError({ password: 'hunter2' }).message).toBe(
      'object Object',
    );
  });

  it('survives a hostile value: a throwing getter, a Proxy, a null prototype', () => {
    const throwing = {
      get message(): string {
        throw new Error('gotcha');
      },
      name: 'Weird',
    };
    expect(() => describeError(throwing)).not.toThrow();

    const proxy = new Proxy(
      {},
      {
        get() {
          throw new Error('trap');
        },
      },
    );
    expect(describeError(proxy).message).toBe('object Object');
    expect(describeError(Object.create(null)).message).toBe('object Object');
  });

  it('treats an error from another realm (name + message strings) as an Error', () => {
    expect(
      describeError({ name: 'FetchError', message: 'boom' }),
    ).toMatchObject({
      name: 'FetchError',
      message: 'boom',
    });
  });

  it('adds a capped stack only with includeStack', () => {
    const error = new Error('with stack');
    error.stack = [
      'Error: with stack',
      ...Array.from({ length: 40 }, (_, i) => `    at f${i}`),
    ].join('\n');
    const described = describeError(error, { includeStack: true });
    expect(described.stack?.split('\n')).toHaveLength(16);
    expect(described.stack).toMatch(/… \(\+26 lines\)$/);
    expect(describeError(error).stack).toBeUndefined();
  });
});
