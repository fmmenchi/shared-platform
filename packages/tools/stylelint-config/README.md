# @fmmenchi/stylelint-config

The Stylelint rules every fmmenchi repository shares.

```bash
pnpm add -D @fmmenchi/stylelint-config
```

| Entry     | Rules                                                                 | For              |
| --------- | --------------------------------------------------------------------- | ---------------- |
| (default) | `stylelint-config-recommended`, plus the at-rules Tailwind adds       | every stylesheet |
| `/tokens` | colours and fonts only from tokens; no raw durations or easing curves | component styles |

```json
{
  "extends": ["@fmmenchi/stylelint-config"],
  "overrides": [
    {
      "files": ["libs/ui/src/**/*.module.css"],
      "extends": ["@fmmenchi/stylelint-config/tokens"]
    }
  ]
}
```

The repository names the files: the stylesheet that defines the tokens has to break every rule in
`/tokens`. Rules about one repository's token names stay there too.

`stylelint` is a peer. Remove `stylelint-config-recommended` and `stylelint-declaration-strict-value`
from the manifest: they come with this package.

The [package page](./docs/index.md) has the full reference. Decision:
[ADR-0037](../../../apps/docusaurus/docs/adr/0037-shared-lint-and-format-configs.md).
