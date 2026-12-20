// L1 judge tool (E2): reads Recorder JSONL, expectation from cellId
// registry (L1Core CELL_DEFS), never a CLI default. Usage:
//   node --import ./tests/register-hook.mjs tools/l1-judge.mjs <file.jsonl>
// E2 PASS here means judge logic only, never E3 physics PASS.
import { readFileSync } from 'node:fs';
import { judgeCell, classify174, repeatStats, judgeTiming,
  compareTrajectories, RECORDER_TOL_POS, RECORDER_TOL_VEL }
  from '../assets/scripts/l1/L1Core.ts';

export function parseJSONL(text) {
  const runs = []; let cur = null;
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const i = line.indexOf('{'); if (i < 0) continue;
    let o; try { o = JSON.parse(line.slice(i)); } catch { continue; }
    if (o.type === 'BEGIN') { cur = { header: o, samples: [], frames: [], frameMaps: [],
      collisions: [], lightRows: [], events: [], end: null }; runs.push(cur); }
    else if (!cur) continue;
    else if (o.type === 'L1-SAMPLE') cur.samples.push(o);
    else if (o.type === 'L1-FRAME-SAMPLE') cur.frames.push(o);
    else if (o.type === 'FRAME') cur.frameMaps.push(o);
    else if (o.type === 'L1-COLLISION') cur.collisions.push(o);
    else if (o.type === 'L1-LIGHT-ROW') cur.lightRows.push(o);
    else if (o.type === 'L1-EVENT') cur.events.push(o);
    else if (o.type === 'END' || o.type === 'ABORTED') cur.end = o;
  }
  return runs;
}
export function judgeJSONL(text) {
  return parseJSONL(text).map(r => {
    const cellId = r.header.l1?.cellId ?? 'unknown';
    const mode = r.header.l1?.recorderMode ?? 'full';
    let judged;
    if (mode === 'off') {
      // Off retains counts only: verdict is about isolation/completion,
      // trajectory consistency is full-vs-light (see recorderCompare).
      const ok = r.samples.length === 0 && r.lightRows.length === 0
        && r.events.length === 0 && !!r.end;
      judged = { verdict: ok ? 'PASS' : 'UNVERIFIED', expectation: 'validate',
        displacement: null,
        reasons: [ok ? 'off isolation: no samples/lightRows/structured events, END present'
                     : 'off isolation broken or END missing'] };
    } else if (mode === 'light') {
      const disp = r.lightRows.length > 1 ? Math.hypot(
        r.lightRows.at(-1).pos.x - r.lightRows[0].pos.x,
        r.lightRows.at(-1).pos.z - r.lightRows[0].pos.z) : null;
      judged = { verdict: disp !== null && disp >= 0.1 && r.samples.length === 0
          ? 'PASS' : 'UNVERIFIED', expectation: 'validate', displacement: disp,
        reasons: [`light independent rows=${r.lightRows.length} recorderSamples=${r.samples.length}`] };
    } else {
      judged = judgeCell(r.samples, r.frames, r.collisions, cellId, r.header.arch,
        r.frameMaps, { runId: r.header.runId,
          coldStart: r.header.l1?.coldStart === true,
          pseudoVelTolerance: r.header.l1?.pseudoVelTolerance ?? null,
          resetIsolation: r.header.l1?.resetIsolation ?? null,
          releaseStep: r.header.l1?.releaseStep ?? null,
          sync: r.header.l1?.sync, syncResult: r.header.l1?.syncResult ?? null,
          guardVmax: r.header.setup?.platform?.vmax ?? null,
          timeline: r.header.l1?.timeline === true,
          // Raw marker: missing/false must stay distinguishable so
          // judgeCell dual-checks it against cellId identity.
          frameStep11: r.header.l1?.frameStep11,
          guardEvents: r.events.filter(e => e.kind === 'support-vel-guard'),
          guardEventCount: r.events.find(e => e.kind === 'l1-summary')
            ?.guardEventCount ?? null,
          guardSummary: r.events.find(e => e.kind === 'l1-summary') ?? null,
          frameStep11Events: r.events.filter(e => e.kind === 'frame-step-11-check'),
          // Report57 D: window evidence from l1-summary into main flow.
          m7001Window: (() => { const sm = r.events.find(e => e.kind === 'l1-summary');
            return sm ? { windowStartStep: sm.windowStartStep ?? null,
              startGap: sm.m7001StartGap ?? null,
              supportStepsInWindow: sm.supportStepsInWindow ?? null,
              windowSteps: sm.windowSteps ?? null } : null; })() });
    }
    return { runId: r.header.runId, arch: r.header.arch, cellId, recorderMode: mode,
      l1: r.header.l1 ?? null, samples: r.samples.length, frames: r.frames.length, frameMaps: r.frameMaps.length,
      collisions: r.collisions.length, lightRows: r.lightRows.length,
      structuredEvents: r.events.length, endStatus: r.end?.status ?? null,
      guardEvents: r.events.filter(e => e.kind === 'support-vel-guard'),
      ...judged, timing: judgeTiming(r.samples),
      startOffset: r.samples.length
        ? r.samples[0].pos.x - (r.header.setup?.charPos?.x ?? r.samples[0].pos.x) : null };
  });
}
export function recorderCompare(text) {
  const runs = parseJSONL(text);
  const full = runs.filter(r => r.header.l1?.recorderMode === 'full'
    && String(r.header.l1?.cellId).includes('P6'));
  const light = runs.filter(r => r.header.l1?.recorderMode === 'light');
  const off = runs.filter(r => r.header.l1?.recorderMode === 'off');
  const pairs = [];
  for (let i = 0; i < Math.min(full.length, light.length); i++) {
    pairs.push(compareTrajectories(
      full[i].samples.map(s => ({ physicsStep: s.physicsStep, pos: s.pos, vel: s.s2 })),
      light[i].lightRows.map(s => ({ physicsStep: s.physicsStep, pos: s.pos, vel: s.vel })),
      RECORDER_TOL_POS, RECORDER_TOL_VEL));
  }
  return { fullRuns: full.length, lightRuns: light.length, offRuns: off.length,
    tolPos: RECORDER_TOL_POS, tolVel: RECORDER_TOL_VEL, pairs,
    offIsolation: off.map(r => ({ samples: r.samples.length,
      lightRows: r.lightRows.length, structuredEvents: r.events.length,
      endStatus: r.end?.status ?? null })) };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').at(-1))) {
  const file = process.argv[2];
  if (!file) { console.error('usage: l1-judge.mjs <file.jsonl>'); process.exit(2); }
  const text = readFileSync(file, 'utf8');
  const results = judgeJSONL(text);
  for (const r of results) console.log(JSON.stringify(r));
  const byCell = {};
  for (const r of results) {
    const k = `${r.cellId}|${r.arch}`;
    (byCell[k] ??= []).push(r.verdict);
  }
  console.log(JSON.stringify({ cellConsistency: Object.fromEntries(
    Object.entries(byCell).map(([k, v]) => [k,
      { n: v.length, verdicts: v, consistent: new Set(v).size === 1 }])) }));
  console.log(JSON.stringify({ recorderCompare: recorderCompare(text) }));
  const cells = [];
  for (const arch of ['A', 'B']) for (const sync of [true, false]) {
    const rs = results.filter(r => r.arch === arch && r.l1?.sync === sync
      && String(r.cellId).includes('P8') && !String(r.cellId).includes('diag')
      && !String(r.cellId).includes('setup') && r.displacement !== null);
    if (rs.length) cells.push({ arch, sync,
      displacements: rs.map(r => r.displacement),
      syncResults: rs.map(r => String(r.l1?.syncResult ?? 'missing')),
      startOffsets: rs.map(r => r.startOffset) });
  }
  // M8 cross-fps: per arch+layer, verdict consistency is the frozen
  // criterion (plan sec.5); displacement range is reported only
  // (丙类 numeric line not frozen, no invented threshold).
  const m8 = {};
  for (const r of results) {
    const m = String(r.cellId).match(/^L1-M8-001-fps(\d+)(?:-(step|wall))?$/);
    if (!m) continue;
    const k = `${r.arch}|${m[2] ?? 'legacy'}`;
    (m8[k] ??= []).push({ fps: Number(m[1]), verdict: r.verdict,
      displacement: r.displacement, samples: r.samples, frameMaps: r.frameMaps });
  }
  if (Object.keys(m8).length) console.log(JSON.stringify({ m8CrossFps:
    Object.fromEntries(Object.entries(m8).map(([k, v]) => {
      const ds = v.map(x => x.displacement).filter(x => x !== null);
      return [k, { cells: v.sort((a, b) => a.fps - b.fps),
        verdictConsistent: new Set(v.map(x => x.verdict)).size === 1,
        displacementRange: ds.length ? Math.max(...ds) - Math.min(...ds) : null }];
    })) }));
  const diag = results.filter(r => String(r.cellId).includes('-diag-'));
  if (diag.length) console.log(JSON.stringify({ bOffDiag: diag.map(r =>
    ({ cellId: r.cellId, startOffset: r.startOffset,
       resetTrace: r.l1?.resetTrace ?? null })) }));
  if (cells.length) console.log(JSON.stringify({ classify174: classify174(cells),
    stats: Object.fromEntries(cells.map(c => [`${c.arch}-sync${c.sync}`,
      repeatStats(c.displacements)])) }));
}
