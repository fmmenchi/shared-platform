---
title: Composite actions
sidebar_label: Composite actions
sidebar_position: 2
---

# Composite actions

Use any of these as a **step**
(`uses: fmmenchi/shared-platform/packages/ops/gh-actions/actions/<name>@gh-actions/v0.1.2`). Run `setup`
first — the others shell out to nx.

## What each one needs granted

A `permissions:` block on a job **replaces** the workflow-level one rather than merging with it, so a
job that declares `contents: write` and nothing else has lost `packages: write` — which is a publish
that 403s after the tags are already pushed. Declare the whole set the job's bricks need:

| Brick             | Permissions                          | Why                                           |
| :---------------- | :----------------------------------- | :-------------------------------------------- |
| `compute-context` | none                                 | Reads `github.*`, calls nothing.              |
| `setup`           | `contents: read`                     | The checkout it runs against.                 |
| `trivy-scan`      | `contents: read`                     | Scans the checkout; the cache needs no scope. |
| `release`         | `contents: write`, `packages: write` | Tags + GitHub Releases; publishing.           |
| `attach-sbom`     | `contents: write`                    | Uploads a Release asset.                      |
| `notify`          | none                                 | Slack secrets only — nothing at GitHub.       |

---

## `compute-context`

One canonical "what kind of run is this?" — pure computation, no inputs, no secrets. Run it once in
a tiny job and let downstream jobs `needs:` it instead of each re-deriving
`github.event_name`/`github.ref` conditions (the drift-prone pattern):

```yaml
jobs:
  context:
    runs-on: ubuntu-latest
    outputs:
      is-release: ${{ steps.ctx.outputs.is-release }}
    steps:
      - uses: actions/checkout@v7
      - id: ctx
        uses: fmmenchi/shared-platform/packages/ops/gh-actions/actions/compute-context@gh-actions/v0.1.2
  release:
    needs: [main, context]
    if: needs.context.outputs.is-release == 'true'
```

| Output              | Description                                                                                       |
| :------------------ | :------------------------------------------------------------------------------------------------ |
| `event`             | Normalized event kind — `pull-request` \| `push` \| `tag` \| `schedule` \| `dispatch` \| `other`. |
| `is-default-branch` | `"true"` on a push to the repository default branch.                                              |
| `is-release`        | `"true"` when the run should release (push to the default branch — the trunk trigger).            |
| `sha-short`         | First 12 characters of the commit SHA.                                                            |
| `ref-slug`          | Branch/tag name sanitized for tags/URLs (lowercase, non-alphanumerics → `-`).                     |

## `setup`

pnpm + Node + a frozen install for an nx workspace.

| Input          | Type   | Default | Description                                                |
| :------------- | :----- | :------ | :--------------------------------------------------------- |
| `node-version` | string | `26`    | Node version to set up.                                    |
| `registry-url` | string | `''`    | npm registry to configure (set only on jobs that publish). |

## `trivy-scan`

Vulnerability + secret scan via `@fmmenchi/nx-trivy` (docker runner), caching the vuln DB per day.

It names no project: it asks the graph which one owns `scan-docker` (the plugin infers the scan
targets onto your workspace root project) and **fails** when nothing does, since an unregistered
plugin would otherwise mean a green job that never scanned. The fix it prints is
`pnpm nx add @fmmenchi/nx-trivy`.

| Input         | Type    | Default | Description                                                                    |
| :------------ | :------ | :------ | :----------------------------------------------------------------------------- |
| `secret-scan` | boolean | `true`  | Also run the secret scan (built-in rules, no DB).                              |
| `cache-db`    | boolean | `true`  | Cache the vulnerability DB per day. Turn it **off** for a weekly-only cadence. |
| `report`      | string  | `''`    | Also write a JSON report here, for attaching to an alert.                      |

**On `report`.** It costs a second scan, and that is deliberate: Trivy writes **either** stdout or
a file, so a single run with `--output` would leave no table in the log. The report pass runs first
with findings _not_ fatal, then the gating pass runs normally — so the report exists even when the
scan is red, which is the only case anyone wants it. The DB is already cached by then. The step also
**fails if the report is missing**, because nx has been caught swallowing flags before and an alert
with nothing attached explains nothing.

**On `cache-db`.** The DB is ~100 MiB to download, ~70 MiB to store, and expires in about 21 hours.
Scanning on every dependency change, caching pays for itself. Scanning once a week, it cannot: the
restored copy is always stale, Trivy throws it away and downloads a fresh one, and the run still
uploads another 70 MiB for a next run that will do the same. Off, the docker runner keeps its own
named volume, which is the zero-config default.

## `release`

Run the `release` target of `@fmmenchi/nx-release` and emit a **record** of what it released — one
`{ project, version, tag }` per release, asked of nx rather than deduced from a git-tag diff. It
finds the target on the workspace root, whatever that project is called, and fails when the plugin is
not registered (`pnpm nx add @fmmenchi/nx-release`). Which packages go out is the plugin's option in
`nx.json`, not an input here, so a preview on a laptop gives the same answer.

| Input          | Type    | Default | Description                                                             |
| :------------- | :------ | :------ | :---------------------------------------------------------------------- |
| `dry-run`      | boolean | `false` | Rehearse: the record is stamped, and no consumable tag list is written. |
| `verbose`      | boolean | `false` | Print the `git` commands the release is about to run.                   |
| `github-token` | string  | –       | **Required.** Tags, GitHub Releases, publishing.                        |

:::tip[Turn `verbose` on when a release misbehaves]

nx logs the `git commit` and `git tag` it is about to run **only** when verbose, so without it a
wrong command is invisible — and a release misbehaves in CI, not on somebody's laptop. A premature
push from the version step (`add → push → commit → tag` instead of `add → commit → tag → push`)
survived exactly as long as nobody could switch this on. Pair it with `dry-run: true` to rehearse.

:::

| Output        | Description                                                |
| :------------ | :--------------------------------------------------------- |
| `result-file` | Path to the record — what the SBOM and notify bricks read. |
| `released`    | How many projects were released (`0` when nothing was).    |
| `version`     | The version, when exactly one tag was cut.                 |
| `tag`         | The tag, on the same terms.                                |
| `tags-file`   | Transitional: the released package tags, one per line.     |

**Use `version`/`tag` instead of `git describe`.** A downstream job that re-derives the version from
git needs `fetch-depth: 0`, a tag glob, and still answers with the PREVIOUS release on a push that
released nothing — it cannot tell "just released 1.4.0" from "released nothing, and 1.4.0 is what
was there before". These outputs come from what nx returned. They are counted in **tags**, not
projects: a fixed release group of fourteen projects has one tag and one version, so both are filled
(and `released` is `14`). They are empty when zero or several tags were cut: independently versioned
packages have no single version, and the record is the honest answer there.

**Gate what follows on `released`**, or a run that released nothing still deploys, announces and
uploads:

```yaml
deploy:
  needs: [release]
  if: needs.release.outputs.released != '0'
  steps:
    - run: echo "shipping ${{ needs.release.outputs.version }}"
```

**It does not gate ITSELF**, though. Sequencing the release after your checks stays in your job
graph — `needs:` — because only the caller can express it.

## `attach-sbom`

For each tag in the release record, generate a CycloneDX SBOM via `@fmmenchi/nx-trivy` and upload
it to that Release as `sbom.cdx.json`. The record carries the project and the version, so nothing here
cuts either out of a tag. Every project with a package.json infers the `sbom` target, so for a tag of
one project this loop — the release record — is the entire policy about who gets one. Non-fatal per
release: a generation or upload failure is a warning, because the release is already out and failing
here helps nobody.

**A tag several projects share gets one SBOM, from the project you name.** A fixed release group cuts
one tag — one Release — for its whole set, and a Release holds one `sbom.cdx.json`. The record cannot
say which project that Release is _of_, so you do: pass the deliverable as `project`. Without it a
shared tag gets **no SBOM and a warning** (the step stays green), rather than one per project uploaded
over each other.

That SBOM is the bill of materials of **that one project** — its third-party dependencies. It is not a
bill of materials of the group: the other members are not listed in it as components (measured: the
SBOM of a project with a `workspace:*` dependency names 209 third-party components and not the sibling
it depends on), and a member the named project does not depend on contributes nothing. One `project`
also means one shared tag: a workspace with two fixed groups gets an SBOM on one of them.

| Input          | Type   | Default | Description                                                                  |
| :------------- | :----- | :------ | :--------------------------------------------------------------------------- |
| `result-file`  | string | `''`    | **Preferred.** The record from the `release` brick.                          |
| `tags-file`    | string | `''`    | Deprecated. One `{project}@{version}` tag per line, split by string surgery. |
| `project`      | string | `''`    | The project whose SBOM describes a tag shared by several projects.           |
| `github-token` | string | –       | **Required.** Token with `contents: write`.                                  |

## `notify`

Deliver notifications to Slack via `@fmmenchi/notify` — every release in a record, or one event you
describe here. It **fails when a message it was asked to send did not arrive** (delivered vs asked,
counted), and skips green — loudly, with a `::notice::` — when the Slack secrets are absent.

A record is announced **per tag**. A tag of one project is announced under that project's name; a tag
several projects share — a fixed release group — is one release and one message, under `app`, with the
workspace changelog when the record carries one (and no changelog otherwise: one member's notes do not
speak for the group). Two shared tags in one record are named by their projects instead, since `app`
twice would be two messages nobody can tell apart.

No project anywhere: an event carries its own identity (`app`), so nothing has to know which of your
projects hosts a notification target.

| Input                      | Type   | Default       | Description                                            |
| :------------------------- | :----- | :------------ | :----------------------------------------------------- |
| `result-file`              | string | `''`          | A release record — one announcement per released tag.  |
| `kind`                     | string | `''`          | Single event instead: `release` or `error`.            |
| `app`                      | string | the repo name | What the message is about.                             |
| `message` / `version`      | string | `''`          | Single event: the error text, or the released version. |
| `url`                      | string | this run      | Single event: where to read more.                      |
| `repository-url`           | string | this repo     | Base URL used to form release links.                   |
| `bot-token` / `channel-id` | string | `''`          | Slack secrets. Absent → skips green.                   |

## `notify-failure`

Asks GitHub which jobs and steps failed in **this run**, and sends that to Slack — with files
attached if you pass any. Put it after the work, gated on `failure()`.

| Input          | Type   | Default       | Description                                                   |
| :------------- | :----- | :------------ | :------------------------------------------------------------ |
| `github-token` | string | –             | **Required.** Needs `actions: read` to read the run's jobs.   |
| `bot-token`    | string | `''`          | Slack bot token — `chat:write`, plus `files:write` to attach. |
| `channel-id`   | string | `''`          | Slack channel ID. Absent → skips green, loudly.               |
| `app`          | string | the repo name | What the message is about.                                    |
| `attachments`  | string | `''`          | Files to attach, one path per line.                           |

**Why it asks instead of being told.** A workflow knows which of its steps it wrote; it does not know
which of its jobs the run lost. A hand-written message ("the audit failed") is a sentence composed
before the failure existed — it survives every change to the pipeline and describes none of them.
This brick reports what actually went red: `• audit › Scan`.

It reads a **failed step inside a still-running job** as well as a failed job, and both are needed:
used from a separate job (`needs:` + `if: failure()`) the failed jobs have concluded, but used from
the SAME job as the thing that broke — a weekly audit alerting on its own scan — that job cannot have
concluded, because this step is part of it.

**It looks again before believing an empty answer.** The jobs API trails the runner: asked in the
moment after a step fails, it can still show that step with no conclusion. In the same-job shape that
moment is exactly when this brick runs, so when nothing failed is found it asks again every 2s, for up
to 30s. A failure visible on the first look — every use from a separate job — is reported at once.

**It fails when it finds nothing.** It was invoked because something went red, so an answer still
empty after the wait means the view is wrong — a token without `actions: read`, or a step placed
before the jobs it reports on — and staying quiet would hide the original failure and this one
together. The error prints the jobs and steps as the API last showed them.

**Attachments arrive in the message's thread**, not loose in the channel, and an attachment that
cannot be sent fails the step **after** the message is posted: an alert with no report is degraded, a
report with no alert is silence. The error says the message already went out, so whoever retries knows
they will duplicate it.
