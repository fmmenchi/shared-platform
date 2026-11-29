# @fmmenchi/prettier-config

The Prettier options every fmmenchi repository shares.

```bash
pnpm add -D @fmmenchi/prettier-config
```

The whole `.prettierrc`, quotes included:

```json
"@fmmenchi/prettier-config"
```

`.prettierignore` stays in the repository: it lists that repository's generated files.

Changing an option reformats every consumer, so it is always a breaking change.

The [package page](./docs/index.md) has the full reference. Decision:
[ADR-0037](../../../apps/docusaurus/docs/adr/0037-shared-lint-and-format-configs.md).
