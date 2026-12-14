// C11/C12 probe diagnostics. Starts UNVERIFIED; only Creator measured data flips.
export type Verdict = 'PASS' | 'FAIL' | 'BLOCKED' | 'UNVERIFIED';
export class DiagLog {
  private lines: string[] = []; private verdicts = new Map<string, Verdict>();
  private t0 = Date.now();
  log(tag: string, msg: string) {
    const line = `[C11C12][${((Date.now()-this.t0)/1000).toFixed(3)}s][${tag}] ${msg}`;
    this.lines.push(line); console.log(line);
  }
  setVerdict(id: string, v: Verdict, reason: string) {
    this.verdicts.set(id, v); this.log('VERDICT', `${id} = ${v} (${reason})`);
  }
  verdict(id: string): Verdict { return this.verdicts.get(id) ?? 'UNVERIFIED'; }
  summary(): string { return ['C11-group-mask','C12-child-structure'].map(id=>`${id}:${this.verdict(id)}`).join(' '); }
  exportText(): string {
    return ['=== C11/C12 collision probe diagnostics ===', `summary: ${this.summary()}`,
      'NOTE: UNVERIFIED = not yet measured in Creator. Node tests never count here.',
      ...this.lines].join('\n');
  }
}
