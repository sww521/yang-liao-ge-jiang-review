// Diagnostics for creator-c01-c10-test. Pattern copied from the verified
// creator-collision-test DiagLog (source noted per plan file-boundary rule),
// extended with DATA-ONLY (C07 tolerance unapproved) and C01-C10 summary.
// Starts UNVERIFIED; only Creator/Bullet measured data flips verdicts.
export type Verdict = 'PASS' | 'FAIL' | 'BLOCKED' | 'UNVERIFIED' | 'DATA-ONLY';
export class DiagLog {
  private lines: string[] = []; private verdicts = new Map<string, Verdict>();
  private t0 = Date.now();
  log(tag: string, msg: string) {
    const line = `[C01C10][${((Date.now() - this.t0) / 1000).toFixed(3)}s][${tag}] ${msg}`;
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
  exportText(): string {
    return ['=== C01-C10 isolated test diagnostics (stage 1: C01/C07 prepared) ===',
      `summary: ${this.summary()}`,
      'NOTE: UNVERIFIED = not measured in Creator. DATA-ONLY = data reported, tolerance unapproved, not PASS.',
      'Node tests never count here.', ...this.lines].join('\n');
  }
}
