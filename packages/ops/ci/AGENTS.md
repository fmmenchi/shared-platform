# AGENTS.md — @fmmenchi/ci

The CI door to [`@fmmenchi/notify`](../../shared/notify): announce a release, or a run that failed.
Part of `shared-platform`; workspace contract in [../../../AGENTS.md](../../../AGENTS.md). Scope
`ops`, type `util`. Human documentation lives in [docs/](./docs/index.md). Releasing is
[`@fmmenchi/nx-release`](../../plugins/release/AGENTS.md).

## Commands

```bash
pnpm nx typecheck @fmmenchi/ci
pnpm nx build @fmmenchi/ci
pnpm nx test @fmmenchi/ci
```

## Rules

- **The notification LOGIC is not here — the entrypoint is.** `fmmenchi-notify` reads events,
  delivers them and counts what arrived; every message is built and sent by `@fmmenchi/notify`, which
  stays the single implementation. This package owns the CI door and nothing about how a message
  looks.

`CLAUDE.md` is a symlink to this file — edit `AGENTS.md` only.
