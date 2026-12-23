// Mutation check: weaken guards in a COPY of WaterCore, the same
// assertions as E2-04/E2-05/E2-10 must FAIL on the mutated copy and
// PASS on the real core. Proves the tests can actually catch defects.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'project/assets/scripts/WaterCore.ts'), 'utf8');
const mutations = [
  ['repeat-guard-removed', s => s.replace(
    'if (this._progress01 > 0 || this.advancing) {', 'if (false) {')],
  ['stale-gen-check-removed', s => s.replace(
    'if (gen !== this.generation) {', 'if (false) {')],
  ['reset-order-check-removed', s => s.replace(
    'if (step !== expected) {', 'if (false) {')],
  // R6: manual wait bound regressed to render frames (120Hz early end)
  ['reset-wait-frame-bound', s => s.replace(
    'if (o.waitedSteps >= max) return { finish: true, reason: \'MAX-PHYSICS-STEPS\' };',
    'if (o.waitedFrames >= max) return { finish: true, reason: \'MAX-PHYSICS-STEPS\' };')],
  // R6: sound overlap guard removed (repeat requests stack)
  ['gear-sound-overlap-removed', s => s.replace(
    'if (nowMs < this.playingUntilMs) {', 'if (false) {')],
];
const checks = (M) => {
  const out = {};
  { const c = new M.WaterCore(); c.enter(-1, 0.7, 0);
    out.repeatRejected = !c.requestInflow('again').ok; }
  { const c = new M.WaterCore(); c.enter(-1, 0.7, 0); const g = c.generation;
    c.bumpGeneration(); c.resetWriteZero();
    out.staleDiscarded = c.tick(1, g).discarded === true && c.progress01 === 0; }
  { const s = new M.ResetSequencer(); s.begin(); s.complete('STOP-INPUT');
    out.orderEnforced = !s.complete('WRITE-PROGRESS-ZERO').ok && s.halted; }
  { // R6: 120Hz render frame 45, only 22 physics steps, not settled
    out.resetWaitPhysicsBound = M.resetWaitDecision({ manualStepOk: true,
      waitedSteps: 22, waitedFrames: 45, settled: false }).finish === false
      && M.resetWaitDecision({ manualStepOk: true, waitedSteps: 45,
        waitedFrames: 90, settled: false }).finish === true; }
  { const g = new M.GearSoundGate(600);
    out.gearSoundNoOverlap = g.tryPlay(0, true).ok
      && !g.tryPlay(200, true).ok && !g.tryPlay(300, false).ok; }
  return out;
};
let fail = 0;
const real = await import(pathToFileURL(join(root, 'project/assets/scripts/WaterCore.ts')).href);
const realChecks = checks(real);
console.log(`REAL ${JSON.stringify(realChecks)}`);
if (!Object.values(realChecks).every(Boolean)) { fail++; console.log('FAIL real core checks'); }
for (const [name, mutate] of mutations) {
  const mutated = mutate(src);
  if (mutated === src) { fail++; console.log(`FAIL mutation ${name} did not apply`); continue; }
  const dir = mkdtempSync(join(tmpdir(), 'water-mut-'));
  const file = join(dir, 'WaterCore.ts');
  writeFileSync(file, mutated);
  const M = await import(pathToFileURL(file).href);
  const r = checks(M);
  const caught = !Object.values(r).every(Boolean);
  console.log(`${caught ? 'PASS' : 'FAIL'} mutation ${name} caught=${caught} ${JSON.stringify(r)}`);
  if (!caught) fail++;
}
console.log(fail ? 'MUTATION RESULT FAIL' : 'MUTATION RESULT PASS (all mutations caught)');
process.exit(fail ? 1 : 0);
