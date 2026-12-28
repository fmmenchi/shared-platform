---
title: Release from CI
sidebar_label: Release from CI
sidebar_position: 2
---

# Release from CI

On GitHub, use the [`release` action](../../../ops/gh-actions/reference/actions.md#release), which
runs this target and turns its record into step outputs. Anywhere else, run the target:

```yaml
- name: Configure git author
  run: |
    git config user.name "github-actions[bot]"
    git config user.email "github-actions[bot]@users.noreply.github.com"

- name: Release
  run: pnpm nx run <root-project>:release --output-style=static --resultFile="$RUNNER_TEMP/release-result.json"
  env:
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
    NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

- **Check out the whole history** (`fetch-depth: 0`): versions count from the last tag.
- **`--output-style=static`** keeps the release's output in the log. Without it nx prints a summary.
- **Read the [record](../reference/targets.md#the-record)** for anything that follows: an SBOM, an
  announcement, a deploy. No releases in it is a normal outcome, not a failure.

## Gate it on a green build

The release job should `need` the job that runs your checks. When that one fails the release is
**skipped, not failed**: no tags, no publish, and no error where you would look for it.
