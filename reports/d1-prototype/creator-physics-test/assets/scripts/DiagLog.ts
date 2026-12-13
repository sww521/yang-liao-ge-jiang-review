// Diagnostic log: every test starts UNVERIFIED. Only measured runtime data in
// Creator may flip a result to PASS/FAIL. Node logic results never enter here.
export type Verdict = 'PASS' | 'FAIL' | 'UNVERIFIED';
export class DiagLog {
  private lines: string[] = [];
  private verdicts = new Map<string, Verdict>();
  private t0 = Date.now();
  log(tag: string, msg: string) {
    const line = `[D1PHYS][${((Date.now() - this.t0) / 1000).toFixed(3)}s][${tag}] ${msg}`;
    this.lines.push(line);
    console.log(line);
  }
  setVerdict(id: string, v: Verdict, reason: string) {
    this.verdicts.set(id, v);
    this.log('VERDICT', `${id} = ${v} (${reason})`);
  }
  verdict(id: string): Verdict { return this.verdicts.get(id) ?? 'UNVERIFIED'; }
  summary(): string {
    const ids = ['A-motor', 'B-brace-script-force', 'C-dynamic-box', 'D-kinematic-platform', 'E-burst-sweep'];
    return ids.map(id => `${id}:${this.verdict(id)}`).join(' ');
  }
  exportText(): string {
    return ['=== D1 Creator physics diagnostics ===', `summary: ${this.summary()}`,
      'NOTE: UNVERIFIED = not yet measured in Creator. PASS requires real run log + screenshot.',
      ...this.lines].join('\n');
  }
}
