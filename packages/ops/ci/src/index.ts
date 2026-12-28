// What the `fmmenchi-notify` entrypoint is made of, and testable without a workflow run.
export {
  describeRunJobs,
  fetchRunJobs,
  findInRunJobs,
  runContextFromEnv,
  runUrl,
} from './run-failures.js';
export type { LookOptions, LookResult, RunContext } from './run-failures.js';
