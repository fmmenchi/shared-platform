# @fmmenchi/nx-release

`nx release` as two targets on the workspace root: a **preview** that changes nothing, and the
release CI runs. Both leave a record of what was released.

```bash
pnpm nx add @fmmenchi/nx-release                 # installs it and registers it in nx.json
pnpm nx run <root-project>:release-preview       # what would go out right now
```

`<root-project>` is the `name` in your root `package.json`.

By default nx releases every package that depends on a changed one, tests included. To release only
what a consumer would receive differently, say so once, in `nx.json`:

```json
{ "plugin": "@fmmenchi/nx-release", "options": { "onlyChanged": true } }
```

- **Documentation:** [docs/](./docs/index.md)
- **Agent entrypoint:** [AGENTS.md](./AGENTS.md)
- **Workspace:** part of [shared-platform](../../../README.md)
