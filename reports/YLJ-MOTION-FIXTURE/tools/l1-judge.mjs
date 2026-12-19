// L1 judge tool (E2): reads Recorder JSONL export, recomputes verdicts
// from raw L1-SAMPLE rows. Usage:
//   node --import ./tests/register-hook.mjs tools/l1-judge.mjs <file.jsonl> [expectation]
// E2 PASS here means judge logic only, never E3 physics PASS.
import { readFileSync } from 'node:fs';
import { judgeRun, classify174, repeatStats, judgeTiming } from '../assets/scripts/l1/L1Core.ts';

export function parseJSONL(text) {
  const runs = []; let cur = null;
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let o; try { o = JSON.parse(line); } catch { continue; }
    if (o.type === 'BEGIN') { cur = { header: o, samples: [], frames: [], collisions: [] }; runs.push(cur); }
    else if (cur && o.type === 'L1-SAMPLE') cur.samples.push(o);
    else if (cur && o.type === 'L1-FRAME-SAMPLE') cur.frames.push(o);
    else if (cur && o.type === 'L1-COLLISION') cur.collisions.push(o);
  }
  return runs;
}
export function judgeJSONL(text, expectation = 'move') {
  return parseJSONL(text).map(r => ({
    runId: r.header.runId, arch: r.header.arch, l1: r.header.l1 ?? null,
    samples: r.samples.length, collisions: r.collisions.length,
    ...judgeRun(r.samples, r.frames, expectation,
      { expectOverwrite: r.header.arch === 'A' && r.frames.length > 0 }),
    timing: judgeTiming(r.samples),
    startOffset: r.samples.length ? r.samples[0].pos.x - (r.header.setup?.charPos?.x ?? r.samples[0].pos.x) : null,
    displacement: r.samples.length > 1
      ? Math.hypot(r.samples.at(-1).pos.x - r.samples[0].pos.x,
                   r.samples.at(-1).pos.z - r.samples[0].pos.z) : null,
  }));
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').at(-1))) {
  const file = process.argv[2];
  if (!file) { console.error('usage: l1-judge.mjs <file.jsonl> [move|still|reject|decay]'); process.exit(2); }
  const results = judgeJSONL(readFileSync(file, 'utf8'), process.argv[3] ?? 'move');
  for (const r of results) console.log(JSON.stringify(r));
  const cells = [];
  for (const arch of ['A', 'B']) for (const sync of [true, false]) {
    const rs = results.filter(r => r.arch === arch && r.l1?.sync === sync
      && String(r.l1?.cellId).includes('P8') && r.displacement !== null);
    if (rs.length) cells.push({ arch, sync,
      displacements: rs.map(r => r.displacement),
      syncResults: rs.map(r => String(r.l1?.syncResult ?? 'missing')),
      startOffsets: rs.map(r => r.startOffset) });
  }
  if (cells.length) console.log(JSON.stringify({ classify174: classify174(cells),
    stats: Object.fromEntries(cells.map(c => [`${c.arch}-sync${c.sync}`, repeatStats(c.displacements)])) }));
}
