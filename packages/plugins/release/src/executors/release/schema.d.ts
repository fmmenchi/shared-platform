export interface ReleaseExecutorSchema {
  dryRun?: boolean;
  onlyChanged?: boolean;
  verbose?: boolean;
  resultFile?: string;
  tagsFile?: string;
}
