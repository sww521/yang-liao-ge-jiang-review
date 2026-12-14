// Diagnostics for creator-c01-c10-test. Pattern copied from the verified
// creator-collision-test DiagLog (source noted per plan file-boundary rule),
// extended with DATA-ONLY (C07 tolerance unapproved) and C01-C10 summary.
// Starts UNVERIFIED; only Creator/Bullet measured data flips verdicts.
//
// LOG EXPORT (2026-12-14): each preview start constructs a new DiagLog
// with a unique runId; every line carries it, bracketed by RUN-BEGIN /
// RUN-END. exportText()/summaryText() contain ONLY this run's lines
// (instance state, never history). finish() prints summaryText() only --
// the old full exportText() dump duplicated every line in the console
// and, combined with copy-all of an uncleared console, made each
// exported file contain all previous runs (~9MB cumulative). Save one
// file per run named creator-run-<runId>.log; never append runs.
export type Verdict = 'PASS' | 'FAIL' | 'BLOCKED' | 'UNVERIFIED' | 'DATA-ONLY';
export function makeRunId(prefix: string): string {
  const d = new Date(); const p = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}` +
    `-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  const rand = Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  return `${prefix}-${stamp}-${rand}`;
}
export class DiagLog {
  readonly runId = makeRunId('C01C10');
  private lines: string[] = []; private verdicts = new Map<string, Verdict>();
  private t0 = Date.now();
  constructor() {
    this.log('RUN-BEGIN', `runId=${this.runId} saveAs=creator-run-${this.runId}.log ` +
      `note=copy-only-this-run-between-RUN-BEGIN-and-RUN-END; clear-console-before-preview`);
  }
  log(tag: string, msg: string) {
    const line = `[C01C10][runId=${this.runId}][${((Date.now() - this.t0) / 1000).toFixed(3)}s][${tag}] ${msg}`;
    this.lines.push(line); console.log(line);
  }
  setVerdict(id: string, v: Verdict, reason: string) {
    this.verdicts.set(id, v); this.log('VERDICT', `${id} = ${v} (${reason})`);
  }
  verdict(id: string): Verdict { return this.verdicts.get(id) ?? 'UNVERIFIED'; }
  summary(): string {
    return ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10']
      .map(id => `${id}:${this.verdict(id)}`).join(' ');
  }
  // Full raw log of THIS run only.
  exportText(): string {
    return [`=== C01-C10 isolated test diagnostics runId=${this.runId} ===`,
      `saveAs=creator-run-${this.runId}.log summary: ${this.summary()}`,
      'NOTE: UNVERIFIED = not measured in Creator. DATA-ONLY = data reported, tolerance unapproved, not PASS.',
      'Node tests never count here.', ...this.lines,
      `[C01C10][runId=${this.runId}][RUN-END] summary: ${this.summary()}`].join('\n');
  }
  // Concise review summary of THIS run: verdicts/DONE/key diagnostics only.
  summaryText(): string {
    const key = this.lines.filter(l =>
      /\[(RUN-BEGIN|ENV|VERDICT|DONE|DIAG-MAX|DIAG-FLUSH)\]/.test(l));
    return [`=== C01-C10 run summary runId=${this.runId} (concise; raw log is separate) ===`,
      `saveRawAs=creator-run-${this.runId}.log saveSummaryAs=creator-run-${this.runId}-summary.log`,
      `summary: ${this.summary()}`, ...key,
      `[C01C10][runId=${this.runId}][RUN-END] summary: ${this.summary()}`].join('\n');
  }
}
