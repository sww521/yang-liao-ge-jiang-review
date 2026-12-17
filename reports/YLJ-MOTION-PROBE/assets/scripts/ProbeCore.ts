// YLJ-MOTION-PROBE-002 pure logic (no 'cc' import, E2-testable in Node).
// Plan baseline R1.2 3cf68d9876151c7f78608dad01e6be920a1997b6.
// Evidence grades A/B/C/D are never upgraded into each other here.
export type CellId = 'P1' | 'P2' | 'P3' | 'P4';
export type ModeId = 'AUTO' | 'MANUAL-1' | 'MANUAL-2' | 'MANUAL-3';
export type ExpId = 'STATIC' | 'HVEL' | 'F' | 'G' | 'IMPULSE';
export interface Vec { x: number; y: number; z: number }
export const snap = (v: Vec): Vec => ({ x: v.x, y: v.y, z: v.z });
export const dist = (a: Vec, b: Vec): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export interface RunDef {
  runKey: string; cell: CellId; mode: ModeId; exp: ExpId; repeat: number;
  creation: 'preset-node-onload-components' | 'runtime-created';
  gravityY: number; durationSteps: number; // at fixedTimeStep=1/60
  initialPos: Vec; initialVel: Vec | null; impulse: Vec | null;
  ground: boolean;
}
export const FIXED = { fixedTimeStep: 1 / 60, mass: 5, linearDamping: 0,
  angularDamping: 0, gravityFallY: -10, hvel: 4, impulseJ: 15, // J=m*dv=5*3 theory only
  bodySize: 0.6, groundTopY: 0 };
const EXPS: { exp: ExpId; steps: number; gravityY: number; pos: Vec;
  vel: Vec | null; impulse: Vec | null; ground: boolean }[] = [
  { exp: 'STATIC', steps: 30, gravityY: 0, pos: {x:0,y:2,z:0}, vel: null, impulse: null, ground: false },
  { exp: 'HVEL', steps: 180, gravityY: 0, pos: {x:0,y:2,z:0}, vel: {x:4,y:0,z:0}, impulse: null, ground: false },
  { exp: 'F', steps: 60, gravityY: -10, pos: {x:0,y:5,z:0}, vel: null, impulse: null, ground: false },
  { exp: 'G', steps: 120, gravityY: -10, pos: {x:0,y:2,z:0}, vel: null, impulse: null, ground: true },
  { exp: 'IMPULSE', steps: 180, gravityY: 0, pos: {x:0,y:2,z:0}, vel: null, impulse: {x:15,y:0,z:0}, ground: false },
];
export function buildMatrix(repeats = 3): RunDef[] {
  const out: RunDef[] = [];
  const cells: { cell: CellId; modes: ModeId[]; creation: RunDef['creation'] }[] = [
    { cell: 'P1', modes: ['AUTO'], creation: 'preset-node-onload-components' },
    { cell: 'P2', modes: ['MANUAL-1', 'MANUAL-2', 'MANUAL-3'], creation: 'preset-node-onload-components' },
    { cell: 'P3', modes: ['AUTO'], creation: 'runtime-created' },
    { cell: 'P4', modes: ['MANUAL-1', 'MANUAL-2', 'MANUAL-3'], creation: 'runtime-created' },
  ];
  for (const c of cells) for (const mode of c.modes) for (const e of EXPS)
    for (let r = 1; r <= repeats; r++) out.push({
      runKey: `${c.cell}-${mode}-${e.exp}-r${r}`, cell: c.cell, mode, exp: e.exp,
      repeat: r, creation: c.creation, gravityY: e.gravityY,
      durationSteps: e.steps, initialPos: snap(e.pos),
      initialVel: e.vel ? snap(e.vel) : null,
      impulse: e.impulse ? snap(e.impulse) : null, ground: e.ground });
  return out;
}
// Expected displacement magnitude (theory, pre-registered, plan 03).
export function expected(exp: ExpId): { disp: number; tolRatio: number } {
  switch (exp) {
    case 'STATIC': return { disp: 0, tolRatio: 0 };
    case 'HVEL': return { disp: 12, tolRatio: 0.05 };
    case 'F': return { disp: 5, tolRatio: 0.10 };
    case 'G': return { disp: 2 - FIXED.bodySize / 2, tolRatio: 0.15 };
    case 'IMPULSE': return { disp: 9, tolRatio: 0.10 };
  }
}
export type Verdict = 'PASS' | 'FAIL' | 'BLOCKED' | 'UNVERIFIED';
export function judgeRun(exp: ExpId, displacement: number,
    complete: boolean): Verdict {
  if (!complete || !Number.isFinite(displacement)) return 'UNVERIFIED';
  const e = expected(exp);
  if (exp === 'STATIC') return displacement < 0.001 ? 'PASS' : 'FAIL';
  return Math.abs(displacement - e.disp) <= e.disp * e.tolRatio ? 'PASS' : 'FAIL';
}
export interface Evidence { A_apiCalled: boolean; B_velocityChanged: boolean;
  C_effectiveIntegration: 'UNVERIFIED' | 'SUPPORTED-BY-CONTRAST';
  D_nodeMovedAsExpected: boolean }
// A/B never imply C; D needs measured displacement; C only via contrast
// summary below, never from a single run.
export function evidenceOf(apiCalled: boolean, velBefore: Vec, velAfter: Vec,
    exp: ExpId, displacement: number, complete: boolean): Evidence {
  return { A_apiCalled: apiCalled,
    B_velocityChanged: dist(velBefore, velAfter) > 0.01,
    C_effectiveIntegration: 'UNVERIFIED',
    D_nodeMovedAsExpected: judgeRun(exp, displacement, complete) === 'PASS' && exp !== 'STATIC' };
}
export interface RunSummary { runKey: string; cell: CellId; mode: ModeId;
  exp: ExpId; verdict: Verdict; displacement: number; contactEvents: number }
// Conservative contrast: C supported for a mode only if AUTO baseline and
// that mode both PASS F and G (independent) and HVEL/IMPULSE, all repeats.
export function contrastC(summaries: RunSummary[]): Record<string, string> {
  const passAll = (mode: ModeId, exp: ExpId) => {
    const s = summaries.filter(x => x.mode === mode && x.exp === exp);
    return s.length > 0 && s.every(x => x.verdict === 'PASS');
  };
  const out: Record<string, string> = {};
  for (const mode of ['AUTO', 'MANUAL-1', 'MANUAL-2', 'MANUAL-3'] as ModeId[]) {
    const ok = (['F', 'G', 'HVEL', 'IMPULSE'] as ExpId[])
      .every(e => passAll(mode, e) && passAll('AUTO', e));
    out[mode] = ok ? 'SUPPORTED-BY-CONTRAST' : 'UNVERIFIED';
  }
  return out;
}
export function fpsStats(frameMs: number[]): { renderFrameRate: number | 'UNVERIFIED' } {
  if (!frameMs.length) return { renderFrameRate: 'UNVERIFIED' };
  const total = frameMs.reduce((a, b) => a + b, 0);
  return { renderFrameRate: total > 0 ? frameMs.length / (total / 1000) : 'UNVERIFIED' };
}
