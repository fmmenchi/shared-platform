---
title: Preview a release
sidebar_label: Preview a release
sidebar_position: 1
---

# Preview a release

See which packages would go out, at which version and with which notes, before you merge or push.

```bash
git fetch --tags
pnpm nx run <root-project>:release-preview
```

It commits, tags, pushes and publishes nothing. It does build the packages, because nx runs your
`preVersionCommand` on a rehearsal too.

Two things decide whether the answer is right:

- **Your tags are current.** Every version counts from the last tag. The preview warns when `origin`
  has tags you do not.
- **Your work is committed.** It reads commits, not the working tree.

Add `--verbose` to see the `git` commands too, in the order the release would run them.

`nx release --dry-run` is not the same question: it ignores this plugin's options.
