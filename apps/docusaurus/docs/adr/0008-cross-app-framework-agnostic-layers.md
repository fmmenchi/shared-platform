# ADR 0008 — What earns a place as a shared layer, and where it lives

- **Status:** accepted (2026-07-27), consolidated 2026-12-28
- **Includes:** 0004 and 0005 (docs, `apps/`), 0020 (where things live), 0026 (formatting), 0036 (email)
- **Deciders:** Fabio Menchicchi

## Context

The platform's first scope listed "UI, AI, data access, security, prompts, analytics, MCP". Several of
those are product concerns. Without a testable bar the monorepo fills with packages no second app can
reuse, each with a version to publish.

## Decision

### 1. Two gates, and both must pass

- **Cross-app reusable:** more than one app would use the same code as it is. Content written per app
  fails: prompts, schemas, queries, an app's MCP surface.
- **Framework-agnostic:** no dependency on a consumer's runtime or framework. The layer ships functions
  and plain data, and the consumer wires them in.

### 2. One concept per package, never a category

"Security" is a category: signing, CSP, CSRF and authorisation are unrelated. So `@fmmenchi/signing`, not
`@fmmenchi/security`. Nor below the concept: HMAC and random tokens both serve signing.

### 3. A pure function first, a port last

When something needs the framework, prefer a function that receives the values already extracted. Add a
port with adapters only for an ongoing runtime capability. An adapter becomes a shared package when more
than one app needs the same binding.

### 4. `packages/` is published, `apps/` is not

The release set is `packages/*/*`. `apps/` (`scope:app`) holds internal applications: it may depend on
any layer, and nothing depends on it. It holds no product apps.

### 5. Docs live with the code

Each project keeps its `docs/`, and `@fmmenchi/nx-docusaurus` assembles the site from them. The synced
tree is generated and ignored by git. A broken link fails the build.

## Layers decided under this bar

### Formatting: `@fmmenchi/formatting`, in `shared`

Three components each built their own `Intl.NumberFormat`, and nothing formatted a date, so every app
wrote its own. The same defects come back each time: a date is a day off, zero disappears, screen and
export disagree.

- Pure, with no dependency beyond `Intl`, because a PDF and an email have to match the screen.
- `Intl`'s vocabulary passes through. Grouping has three named states, because `useGrouping: true` means
  _always_ and puts a separator in `1234`, which Italian does not write.
- The time zone is a parameter the app states once.
- The design system **binds** it and does not port it: there is one `Intl`, so there is nothing to
  choose. A value on its own uses the reader's locale; a value inside our copy uses the copy's.
- It returns an empty string for an absent value. What absence looks like belongs to the screen.
- `Date` and `Intl`, not Temporal, which is not Baseline.

### Email: `@fmmenchi/email`, in `server`

A notification tells a channel that something happened. A transactional email is composed for one
recipient from a template. They have different payloads, and an MJML toolchain does not fit in `notify`,
which is pure and `shared`.

- `template → renderer → EmailMessage → transport`. The core imports no implementation: each has its own
  subpath and an optional peer.
- No template, layout or brand value is in the package.
- A message the provider did not accept rejects with an `EmailSendError` that says whether to retry. A
  field a provider cannot carry is refused, not dropped.
- Escaping is the consumer's job. `escape()` is provided, and forgetting it cannot be detected.
- It is the one layer designed from its contract rather than extracted from working code. Its first
  consumer is its first test.

### Rejected: prompts

The content is per app, and the engine under it is thin and tied to a format.

## Consequences

- New layers are extracted, not invented: found working in an app, then reduced to the part without a
  framework.
- `sorting/compare.ts` and `filtering/filter.ts` in `ui` can move to `shared` the day a server has to
  answer the same question.
- An operations alert sent by email would be a `notify` transport exported from the email side, since
  `shared` cannot depend on `server`. Nothing asks for it yet.
