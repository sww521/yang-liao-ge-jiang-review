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
  relToPlatform: string; penetrationMm: number;
}
export interface FrameMap { renderFrame: number; steps: number[]; actualFps: number;
  dtMs: number; substeps: number; targetFps?: number }
import type { StepSample, FrameSample, CollisionEvent } from '../l1/L1Core';
export interface TransitionRow { physicsStep: number; renderFrame: number;
  from: string; to: string; reason: string }

const fmt = (n: number): string => Number.isFinite(n) ? n.toFixed(4) : 'NaN';
export const v3s = (v: { x: number; y: number; z: number }): string =>
  `${fmt(v.x)},${fmt(v.y)},${fmt(v.z)}`;

export class Recorder {
  readonly runId: string;
  private header: Record<string, unknown>;
  readonly rows: StepRow[] = [];
  readonly events: string[] = [];
  readonly frameMaps: FrameMap[] = [];
  readonly transitions: TransitionRow[] = [];
  readonly samples: StepSample[] = [];
  readonly frameSamples: FrameSample[] = [];
  readonly collisionEvents: CollisionEvent[] = [];
  readonly structuredEvents: Record<string, unknown>[] = [];
  status: 'RUNNING' | 'END' | 'ABORTED' = 'RUNNING';
  private ended = false;
  readonly mode: 'full' | 'light' | 'off';
  constructor(runId: string, header: Record<string, unknown>,
              mode: 'full' | 'light' | 'off' = 'full') {
    this.runId = runId; this.header = header; this.mode = mode;
    this.events.push(`BEGIN runId=${runId} ${JSON.stringify(header)}`);
  }
  // Fix item 5: true isolation. light/off collect NOTHING via Recorder;
  // their trajectories live in independent arrays in FixtureMain.
  event(line: string): void { if (this.mode === 'full') this.events.push(line); }
  sample(s: StepSample): void { if (this.mode === 'full') this.samples.push(s); }
  frameSample(f: FrameSample): void { if (this.mode === 'full') this.frameSamples.push(f); }
  collision(e: CollisionEvent): void { if (this.mode === 'full') this.collisionEvents.push(e); }
  // Gate closure: structured events are Recorder data; light/off must
  // NOT smuggle trajectories through here. Only full collects.
  structured(e: Record<string, unknown>): void {
    if (this.mode === 'full') this.structuredEvents.push(e); }
  row(r: StepRow): void { if (this.mode === 'full') this.rows.push(r); }
  frame(m: FrameMap): void { if (this.mode === 'full') this.frameMaps.push(m); }
  transition(r: TransitionRow): void {
    if (this.mode !== 'full') return;
    this.transitions.push(r);
    this.events.push(`TRANSITION step=${r.physicsStep} renderFrame=${r.renderFrame} ${r.from}->${r.to} reason=${r.reason}`);
  }
  end(summary: string): void { this.finish('END', summary); }
  // Abort is NOT a normal END (R1-01): data saved, terminal marker ABORTED.
  abort(summary: string): void { this.finish('ABORTED', summary); }
  private finish(kind: 'END' | 'ABORTED', summary: string): void {
    if (this.ended) return; this.ended = true; this.status = kind;
    this.events.push(`${kind} runId=${this.runId} rows=${this.rows.length} ${summary}`);
  }
  toJSONL(): string {
    const lines = [JSON.stringify({ type: 'BEGIN', runId: this.runId, ...this.header })];
    for (const e of this.events.slice(1, -1)) lines.push(JSON.stringify({ type: 'EVENT', line: e }));
    for (const f of this.frameMaps) lines.push(JSON.stringify({ type: 'FRAME', ...f }));
    for (const tr of this.transitions) lines.push(JSON.stringify({ type: 'TRANSITION', ...tr }));
    for (const r of this.rows) lines.push(JSON.stringify({ type: 'STEP', ...r }));
    for (const s of this.samples) lines.push(JSON.stringify({ type: 'L1-SAMPLE', ...s }));
    for (const f of this.frameSamples) lines.push(JSON.stringify({ type: 'L1-FRAME-SAMPLE', ...f }));
    for (const c of this.collisionEvents) lines.push(JSON.stringify({ type: 'L1-COLLISION', ...c }));
    for (const e of this.structuredEvents) lines.push(JSON.stringify({ type: 'L1-EVENT', ...e }));
    lines.push(JSON.stringify({ type: this.status === 'ABORTED' ? 'ABORTED' : 'END',
      runId: this.runId, rows: this.rows.length, status: this.status }));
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

// Independent light sampler (gate closure): NOT part of Recorder.
// Preallocated numeric rows only; exported as L1-LIGHT-ROW lines by the
// fixture, never via Recorder.structuredEvents.
export class LightSampler {
  readonly rows: { physicsStep: number; pos: {x:number;y:number;z:number};
    vel: {x:number;y:number;z:number} }[] = [];
  push(physicsStep: number, pos: {x:number;y:number;z:number},
       vel: {x:number;y:number;z:number}): void {
    this.rows.push({ physicsStep, pos: { ...pos }, vel: { ...vel } });
  }
  toJSONL(): string {
    return this.rows.map(r => JSON.stringify({ type: 'L1-LIGHT-ROW', ...r })).join('\n');
  }
}
