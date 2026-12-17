// Recorder: read-only data collection. One row per physics step.
// runId + BEGIN/END + parameter snapshot; CSV and JSONL export.
// renderFrame -> physicsStep mapping recorded per render frame (plan R1.1:
// impulse survival for A is judged from this mapping, never preset).
export interface StepRow {
  physicsStep: number; renderFrame: number; wallMs: number;
  pos: string; vel: string; input: string; state: string;
  grounded: boolean; contacts: string;
  boxPos: string; boxVel: string; boxType: string; boxMass: number;
  platformPos: string; platformVel: string;
}
export interface FrameMap { renderFrame: number; steps: number[]; actualFps: number }

const fmt = (n: number): string => Number.isFinite(n) ? n.toFixed(4) : 'NaN';
export const v3s = (v: { x: number; y: number; z: number }): string =>
  `${fmt(v.x)},${fmt(v.y)},${fmt(v.z)}`;

export class Recorder {
  readonly runId: string;
  private header: Record<string, unknown>;
  readonly rows: StepRow[] = [];
  readonly events: string[] = [];
  readonly frameMaps: FrameMap[] = [];
  private ended = false;
  constructor(runId: string, header: Record<string, unknown>) {
    this.runId = runId; this.header = header;
    this.events.push(`BEGIN runId=${runId} ${JSON.stringify(header)}`);
  }
  event(line: string): void { this.events.push(line); }
  row(r: StepRow): void { this.rows.push(r); }
  frame(m: FrameMap): void { this.frameMaps.push(m); }
  end(summary: string): void {
    if (this.ended) return; this.ended = true;
    this.events.push(`END runId=${this.runId} rows=${this.rows.length} ${summary}`);
  }
  toJSONL(): string {
    const lines = [JSON.stringify({ type: 'BEGIN', runId: this.runId, ...this.header })];
    for (const e of this.events.slice(1, -1)) lines.push(JSON.stringify({ type: 'EVENT', line: e }));
    for (const f of this.frameMaps) lines.push(JSON.stringify({ type: 'FRAME', ...f }));
    for (const r of this.rows) lines.push(JSON.stringify({ type: 'STEP', ...r }));
    lines.push(JSON.stringify({ type: 'END', runId: this.runId, rows: this.rows.length }));
    return lines.join('\n');
  }
  toCSV(): string {
    const head = 'physicsStep,renderFrame,wallMs,posX,posY,posZ,velX,velY,velZ,state,grounded,boxType,boxMass';
    const lines = [head];
    for (const r of this.rows) {
      lines.push([r.physicsStep, r.renderFrame, r.wallMs.toFixed(1),
        ...r.pos.split(','), ...r.vel.split(','), r.state, r.grounded ? 1 : 0,
        r.boxType, r.boxMass].join(','));
    }
    return lines.join('\n');
  }
}

// Impulse survival: consecutive steps after eventStep where horizontal
// velocity deviates from input target by > 0.2 m/s (plan 03 definition).
export function impulseSurvivalSteps(
  vels: { x: number; z: number }[], target: { x: number; z: number },
  eventIndex: number): number {
  let n = 0;
  for (let i = eventIndex; i < vels.length; i++) {
    const d = Math.hypot(vels[i].x - target.x, vels[i].z - target.z);
    if (d > 0.2) n++; else break;
  }
  return n;
}
