// R1: path adapted only (../project/ -> ../../../formal-top-hit-burst-001/) so the test runs against the final candidate; assertions unchanged.
// E2: six-clip async load gate (YLJ-FORMAL-INTEGRATION-V13-E3-CLOSURE-001)
// Proves: all-success, single failure, single delayed, name mismatch,
// duplicate prevention, attach-once, and ProductionAssembly wiring order.
import fs from 'node:fs';
let pass = 0, fail = 0;
const ok = (n, c) => { c ? pass++ : fail++; console.log((c ? 'PASS' : 'FAIL'), n); };
const gate = await import('../../../formal-top-hit-burst-001/assets/scripts/d1/AnimationClipGate.ts');
const { EXPECTED_CLIPS, verifyClipSet, loadExpectedClips, attachClipsOnce } = gate;
ok('expected six clips exact', JSON.stringify(EXPECTED_CLIPS) ===
  JSON.stringify(['idle', 'charge', 'sprint', 'landing', 'respawn_sheepish', 'intro']));

// 4.1 all six succeed (out of order completion)
{
  const delays = { idle: 30, charge: 5, sprint: 20, landing: 1, respawn_sheepish: 15, intro: 10 };
  const done = [];
  const results = await loadExpectedClips(EXPECTED_CLIPS, (name) =>
    new Promise((res) => setTimeout(() => { done.push(name); res({ name }); }, delays[name])));
  ok('4.1 six results recorded', results.length === 6);
  ok('4.1 all six ok', results.every((r) => r.ok));
  ok('4.1 result order = expected order', results.map((r) => r.name).join('/') === EXPECTED_CLIPS.join('/'));
  ok('4.1 completion count = 6 before return', done.length === 6);
  const attached = [];
  const existing = [];
  const ar = attachClipsOnce(existing, results, (clip) => { attached.push(clip.name); existing.push(clip.name); });
  ok('4.1 attach all six once', ar.ok && attached.length === 6 && new Set(attached).size === 6);
  ok('4.1 verifyClipSet ok, no duplicates', verifyClipSet(existing).ok === true);
  // attach again: nothing duplicated
  const ar2 = attachClipsOnce(existing, results, (clip) => attached.push(clip.name));
  ok('4.1 re-attach adds nothing (no duplicates)', ar2.ok && attached.length === 6);
  // idle/sprint/charge present for switching regression (resource level)
  ok('4.4 idle/sprint/charge present', ['idle', 'sprint', 'charge'].every((n) => existing.includes(n)));
  ok('4.4 landing/respawn_sheepish/intro present',
    ['landing', 'respawn_sheepish', 'intro'].every((n) => existing.includes(n)));
}

// 4.2 one clip fails: identified, others not misreported, no all-ok
{
  const results = await loadExpectedClips(EXPECTED_CLIPS, (name) =>
    name === 'sprint' ? Promise.reject(new Error('missing-asset')) : Promise.resolve({ name }));
  const bad = results.filter((r) => !r.ok);
  ok('4.2 exactly one failure', bad.length === 1);
  ok('4.2 failure identifies sprint + stage', bad[0].name === 'sprint' && bad[0].stage === 'load');
  ok('4.2 five successes still recorded', results.filter((r) => r.ok).length === 5);
  ok('4.2 not all-ok (READY must stay closed)', results.every((r) => r.ok) === false);
  const v = verifyClipSet(results.filter((r) => r.ok).map((r) => r.name));
  ok('4.2 verify reports missing sprint', v.ok === false && v.missing.join() === 'sprint');
}
// 4.2b null clip and name mismatch are failures, not successes
{
  const results = await loadExpectedClips(EXPECTED_CLIPS, (name) =>
    name === 'idle' ? Promise.resolve(null)
      : name === 'intro' ? Promise.resolve({ name: 'wrong_name' })
        : Promise.resolve({ name }));
  const bad = Object.fromEntries(results.filter((r) => !r.ok).map((r) => [r.name, r.stage]));
  ok('4.2b null clip fails at empty-check', bad.idle === 'empty-check');
  ok('4.2b name mismatch fails at name-check', bad.intro === 'name-check');
}
// 4.3 one clip delayed: gate does not resolve early
{
  let release;
  const slow = new Promise((res) => { release = () => res({ name: 'landing' }); });
  let settled = false;
  const p = loadExpectedClips(EXPECTED_CLIPS, (name) =>
    name === 'landing' ? slow : Promise.resolve({ name }))
    .then((r) => { settled = true; return r; });
  await new Promise((r) => setTimeout(r, 60));
  ok('4.3 five done but gate not settled (no early READY)', settled === false);
  release();
  const results = await p;
  ok('4.3 after last clip gate settles all-ok', settled === true && results.every((r) => r.ok));
}
// duplicates in existing set are a failure
{
  const v = verifyClipSet([...EXPECTED_CLIPS, 'idle']);
  ok('duplicate idle detected', v.ok === false && v.duplicates.join() === 'idle');
  const ar = attachClipsOnce([...EXPECTED_CLIPS, 'idle'],
    EXPECTED_CLIPS.map((name) => ({ name, ok: true, clip: { name } })), () => {});
  ok('attach refuses duplicate existing set', ar.ok === false);
}
// addClip throwing is recorded, not swallowed as success
{
  const existing = [];
  const ar = attachClipsOnce(existing,
    EXPECTED_CLIPS.map((name) => ({ name, ok: true, clip: { name } })),
    (clip) => { if (clip.name === 'charge') throw new Error('add-boom'); existing.push(clip.name); });
  ok('addClip failure recorded with clip+stage',
    ar.ok === false && ar.failures.length === 1 && ar.failures[0].name === 'charge' && ar.failures[0].stage === 'attach');
}
// ProductionAssembly wiring (static, same production file Creator runs)
{
  const src = fs.readFileSync(new URL('../../../formal-top-hit-burst-001/assets/scripts/d1/ProductionAssembly.ts', import.meta.url), 'utf8');
  ok('wiring: no tautology every(()=>true)', !src.includes('every(()=>true)'));
  ok('wiring: no >=0 always-true gate', !src.includes('>=0&&'));
  ok('wiring: uses loadExpectedClips + verifyClipSet',
    src.includes('loadExpectedClips') && src.includes('verifyClipSet'));
  const iAwait = src.indexOf('await loadExpectedClips');
  const iReady = src.indexOf('this.finishReady()', iAwait);
  ok('wiring: finishReady only after awaited clip load', iAwait > 0 && iReady > iAwait);
  ok('wiring: failure path logs ANIM-LOAD-FAIL and keeps ready closed',
    src.includes('ANIM-LOAD-FAIL') && src.includes('ready stays closed'));
  ok('wiring: BUILD diagnostic stripped in V14', !src.includes('E3-CLOSURE-v13')&&!src.includes('E4-ENV'));
  ok('wiring: topHit enabled V1.1 (was topHit:null, adjudication changed)', src.includes('topHitBurstActionParams')&&src.includes('TOPHIT-ENABLED'));
}
console.log(`E2 animation-clip-gate ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
