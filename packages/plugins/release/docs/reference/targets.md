---
title: Targets, options and the record
sidebar_label: Targets and options
sidebar_position: 1
---

# Targets, options and the record

## Targets

Inferred on the workspace root project, never cached.

| Target            | What it does                              |
| ----------------- | ----------------------------------------- |
| `release-preview` | Prints what a release would do right now. |
| `release`         | Commits, tags, pushes and publishes.      |

## Plugin options

In `nx.json`, so the preview and CI cannot disagree.

| Option        | Default | Description                                                    |
| ------------- | ------- | -------------------------------------------------------------- |
| `onlyChanged` | `false` | Release only the packages a consumer would receive differently |

## Command-line options

| Option         | Description                                                                    |
| -------------- | ------------------------------------------------------------------------------ |
| `--verbose`    | Print the `git` commands.                                                      |
| `--resultFile` | Write the record here, relative to the workspace root.                         |
| `--tagsFile`   | Write the released package tags here, one per line. Left empty on a rehearsal. |

## `onlyChanged`

A package is released when, since its last tag:

- a releasing commit touched its own files, or those of a project it **inlines**;
- or it publishes the exact version (`workspace:*`, `^`, `~`) of a package being released.

Dev dependencies do not count, and neither does a peer written as a range: it already accepts the new
version. A commit that touches only root files (`nx.json`, the lockfile) releases nothing. A package
never released before always goes out.

:::warning[Declare what you inline]

If a build copies another project's code into the package, list that project under
`nx.implicitDependencies`. Nothing in the graph can tell it from a test's import, and without it a
fix there never ships.

:::

It needs independent versions, and refuses a fixed release group.

## The record

```json
{
  "dryRun": false,
  "releases": [
    {
      "project": "@acme/ui",
      "version": "1.2.0",
      "tag": "@acme/ui@1.2.0",
      "notes": "…"
    }
  ]
}
```

One entry per project. A fixed group cuts **one tag for many projects**, so whatever reads this must
work per tag. With a workspace changelog the record also carries `workspace: { version, tag, notes }`.

It is written before publishing: when a registry refuses a package the target fails, and the tags, the
hosted releases and the record all stand.

## `init`

Registers the plugin in `nx.json`, and leaves an existing registration alone. `--onlyChanged` writes
that option too.
