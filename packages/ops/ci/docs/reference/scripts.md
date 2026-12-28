---
title: The script
sidebar_label: The script
sidebar_position: 1
---

# `fmmenchi-notify`

Pass one input:

| Option                   | What it announces                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `--releaseResult=<path>` | every release in a [record](../../../plugins/nx-release/reference/targets.md#the-record), one message per tag |
| `--fromRun`              | the jobs and steps this workflow run lost, asked of GitHub                                                    |
| `--eventsFile=<path>`    | events you wrote yourself. `NOTIFY_EVENTS_FILE` does the same                                                 |

`--attach=<path>` adds a file and can be repeated.
