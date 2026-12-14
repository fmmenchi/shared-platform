# @fmmenchi/notify

A small, **channel-agnostic** notification brick. You build a neutral notification once and hand it
to one or more **transports** — Slack today, email/webhook tomorrow (a new transport, not a new
package). No framework, no Nx: call it from an app, a Worker, or a CI step.

```ts
import { notify, slack, releaseNotification } from '@fmmenchi/notify';

const channel = slack({
  token: process.env.SLACK_BOT_TOKEN!, // xoxb-… with chat:write
  channel: process.env.SLACK_CHANNEL_ID!, // C… (the ID, not the name)
});

await notify(
  channel,
  releaseNotification(
    'myapp',
    '1.2.0',
    'https://github.com/…/releases/tag/v1.2.0',
    {
      fromRef: 'e99cade',
      toRef: '7a831c7',
      commits: [{ sha: '565fee8', subject: 'fix: …' }],
    },
  ),
);

// One notification, many channels — the point of the abstraction:
// await notify([slack(cfg), email(cfg)], errorNotification('myapp', 'deploy failed', runUrl));
```

## The seam: neutral notification → transport

A `Notification` (`kind`, `text`, `title`, `body`, `actions`) carries **no** channel schema — the
Slack transport renders it into Block Kit and converts the markdown body to mrkdwn; another transport
would render it its own way. Adding a channel means implementing `Transport.send`, nothing else.

## Why a transport, not `curl`

Slack answers **HTTP 200 even when it rejects the message** — a bad token, an uninvited channel, a
malformed block all come back `200` with `{ "ok": false }`. The Slack transport parses the body and
throws with the error code, so a caller can't report success and deliver nothing. That is the one
behaviour a shell script can't guarantee and a unit test can.

## API

| Export                                                   | Purpose                                                         |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| `notify(transport \| transport[], notification)`         | Fan a notification out to one or many transports.               |
| `slack({ token, channel })`                              | The Slack `Transport`. Throws on transport error or `ok:false`. |
| `releaseNotification(appName, version, url, changelog?)` | Neutral release notification; `version` is bare (no `v`).       |
| `errorNotification(appName, message, url, detail?)`      | Neutral error alert; `detail.actionLabel` names the button.     |
| `formatChangelog({fromRef, toRef, commits})`             | Markdown changelog: `from → to` + bullets, capped at 15.        |
| `errorReporter(options)` → `report(error, context)`      | Throttled, redacted error reports. See below.                   |

## Error reporting

`errorReporter` is the layer between "an Error was thrown" and "a notification was sent", for an
app's server errors:

```ts
import { errorReporter, slack } from '@fmmenchi/notify';

const report = errorReporter({
  transport: slack({ token, channel }),
  appName: 'myapp',
  url: 'https://logs.example/myapp', // the button; `context.url` overrides it per report
  redact: (text) => text.replace(/[\w.+-]+@[\w.-]+/g, '[email]'), // the app's own rules
});

// In an error boundary, a request handler, a job runner — it never throws, never hangs:
await report(error, {
  where: 'action routes/admin/reservations.$id',
  fields: { reservation: id },
});
```

- **What is read from the thrown value:** its `name`, its `message` (capped at 300 chars), the
  NAMES along its `cause` chain and, only with `includeStack`, a capped stack. Never its other
  properties and never `JSON.stringify`: an arbitrary object is where the request body and the user
  record live. A thrown non-Error is described by its type (`object Booking`, `number: 42`).
- **Redaction** runs over the finished notification — title, fallback text, body, fields, the
  button's label and link — and over the reporter's own log lines. If `redact` throws, nothing is
  sent: the outcome is `failed`, never an unredacted report.
- **Throttling.** The same fingerprint — `where` + error name + the message with numbers, ids and
  quoted values taken out, or `context.fingerprint` — goes out once per `windowMs` (1 h). The next
  one that goes out starts with `+12 since 14:03 UTC`. Distinct errors are capped at `maxPerHour`
  (20) per clock hour (UTC); what the cap dropped is reported once, with the first report after the
  hour turns.
- **State is in memory, per process.** A restart forgets every window and counter, and each replica
  of an app keeps its own. There is no timer: a cap summary waits for the next report.
- **Never throws, never hangs.** It waits at most `timeoutMs` (3 s) for the transports; a slow send
  is abandoned, not cancelled (a `Transport` takes no abort signal), and may still land later. A
  failure is logged once through `logger` (default `console.error`) and answered as `failed`. Bad
  options throw when the reporter is CREATED — at startup, not at the first error.

To fire these from CI, see **`@fmmenchi/ci`** — its `fmmenchi-notify` bin reads a batch of events (or a release record), delivers them through this library, and fails when one it was asked to send did not arrive.
