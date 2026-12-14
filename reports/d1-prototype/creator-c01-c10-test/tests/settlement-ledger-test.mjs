// Node pure-logic tests for SettlementLedger. NODE-TESTED only:
// these never prove Creator/Bullet behaviour and never flip C01-C10 verdicts.
import { SettlementLedger, gainForCount, theoreticalDeltaV, threePointDeltas,
  expectedContactSteps, minSettlementGapMs, planFixedSteps, COOLDOWN_MS }
  from '../assets/scripts/SettlementLedger.ts';
let pass = 0, fail = 0;
const ok = (n, c) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n); };
const STEP = 1000 / 60;

// C01 logic: first contact settles once, gain 8, cooldown 650 sim-ms
let L = new SettlementLedger(); L.enter('box-light-1');
let r = L.trySettle('box-light-1', 10, 10 * STEP);
ok('C01 first settle gain8', r.ok && r.gain === 8 && L.qi === 8);
ok('C01 cooldown set 650', Math.abs(L.cooldownRemainingMs(10 * STEP) - COOLDOWN_MS) < 1e-9);
ok('continuous contact no re-settle', !L.trySettle('box-light-1', 11, 11 * STEP).ok);
// global cooldown blocks other target (C03 logic)
L.enter('box-heavy-1');
ok('global cooldown blocks other', L.trySettle('box-heavy-1', 20, 20 * STEP).reason === 'global-cooldown');
// exit + re-enter before 650 blocked; after 650 second gain 7.5 (C04 logic)
L.exit('box-light-1'); L.enter('box-light-1');
ok('re-enter <650 blocked', !L.trySettle('box-light-1', 48, 48 * STEP).ok);
L.exit('box-light-1'); L.enter('box-light-1');
r = L.trySettle('box-light-1', 50, 50 * STEP); // 40 steps after settle = 666ms
ok('second settle 7.5 count2', r.ok && r.gain === 7.5 && L.countOf('box-light-1') === 2);
ok('settlement gap >=650 sim-ms', minSettlementGapMs(L.settlements) >= COOLDOWN_MS);
// third gain undecided, not invented
ok('gain seq beyond 7.5 undecided', gainForCount(2) === null);
L.exit('box-light-1'); L.enter('box-light-1');
ok('third settle refused undecided', L.trySettle('box-light-1', 200, 200 * STEP).reason === 'q12-sequence-undecided');
// qi cap
let L2 = new SettlementLedger(); L2.qi = 97; L2.enter('a');
ok('qi capped 100', L2.trySettle('a', 0, 0).qiAfter === 100);
// duplicate enter / exit bookkeeping
let L3 = new SettlementLedger();
ok('enter once', L3.enter('a') === true && L3.enter('a') === false);
ok('exit once', L3.exit('a') === true && L3.exit('a') === false);
ok('settle without contact refused', L3.trySettle('a', 0, 0).reason === 'not-in-contact');

// C05 candidate arbitration: order-independent, lexicographic, window delay
function c05(order) {
  const l = new SettlementLedger();
  for (const id of order) { l.enter(id); l.collectCandidate(id, 100); }
  const early = l.arbitrate(101, 101 * STEP);
  const done = l.arbitrate(102, 102 * STEP);
  return { l, early, done };
}
let a = c05(['box-b', 'box-a']), b = c05(['box-a', 'box-b']);
ok('C05 not ready inside window', a.early.record === null);
ok('C05 lexicographic regardless of order', a.done.selected === 'box-a' && b.done.selected === 'box-a');
ok('C05 delay = window steps', a.done.delaySteps === 2);
ok('C05 unselected no ledger', a.l.countOf('box-b') === 0 && a.done.unselected.join() === 'box-b');
ok('C05 unselected continuous no补结', !a.l.trySettle('box-b', 200, 200 * STEP).ok);
a.l.exit('box-b'); a.l.enter('box-b');
ok('C05 unselected exit+re-enter can settle', a.l.trySettle('box-b', 201, 201 * STEP).ok);
ok('C05 cooldown starts at settle time', Math.abs(a.l.cooldownRemainingMs(201 * STEP) - 650) < 1e-9);

// C08 Reset: retain qi/count/cooldown, decrement by sim time only
let L4 = new SettlementLedger(); L4.enter('a'); L4.trySettle('a', 0, 0);
const before = L4.cooldownRemainingMs(10 * STEP);
L4.reset();
ok('C08 reset retains qi+count', L4.qi === 8 && L4.countOf('a') === 1);
ok('C08 cooldown continuous decrement', Math.abs(
  L4.cooldownRemainingMs(10 * STEP) - before) < 1e-9 &&
  Math.abs(SettlementLedger.expectedCooldownAfterReset(before, 5 * STEP) -
    L4.cooldownRemainingMs(15 * STEP)) < 1e-9);
L4.enter('a');
ok('C08 reset no immediate settle', !L4.trySettle('a', 11, 11 * STEP).ok);
// C09 box return retains ledger
let L5 = new SettlementLedger(); L5.enter('a'); L5.trySettle('a', 0, 0); L5.boxReturn('a');
L5.enter('a');
ok('C09 return keeps decay 7.5', L5.trySettle('a', 100, 100 * STEP).gain === 7.5);

// C07 math: theoretical dv and three-point separation
let dv = theoreticalDeltaV({ x: 6, y: 0, z: 0 }, 2);
ok('C07 theoretical dv=J/m', dv.x === 3);
let tp = threePointDeltas({x:0,y:0,z:0}, {x:3,y:0,z:0}, {x:2.9,y:-0.16,z:0});
ok('C07 script vs physics delta separated',
  tp.scriptDelta.x === 3 && Math.abs(tp.physicsDelta.x + 0.1) < 1e-9 && tp.physicsDelta.y === -0.16);

// C10 expected contact from geometry only
let pos = [-2, -1.2, -1.0, -0.5, 0.5, 1.2, 2];
let exp = expectedContactSteps(pos, -0.7, 0.7, 0.35);
ok('C10 expected enter/exit steps', exp.enters.join() === '2' && exp.exits.join() === '5');

// --- C05 boundary: adjacent-step enter joins same window ---
let L6 = new SettlementLedger();
L6.enter('box-b'); L6.collectCandidate('box-b', 100);
L6.enter('box-a'); L6.collectCandidate('box-a', 101); // adjacent step
ok('C05 adjacent-step both in window', L6.candidateIds().sort().join() === 'box-a,box-b');
ok('C05 adjacent arbitrate at 101 too early', L6.arbitrate(101, 101 * STEP).record === null);
let r6 = L6.arbitrate(102, 102 * STEP);
ok('C05 adjacent-step lexicographic wins', r6.selected === 'box-a' && r6.record.ok && r6.delaySteps === 2);
// --- C05 boundary: enter at window close (start+2) does NOT join ---
let L7 = new SettlementLedger();
L7.enter('box-b'); L7.collectCandidate('box-b', 100);
L7.enter('box-a'); L7.collectCandidate('box-a', 102); // window closed
ok('C05 close-step enter queued next window',
  L7.candidateIds().join() === 'box-b' && L7.nextCandidateIds().join() === 'box-a');
let r7 = L7.arbitrate(102, 102 * STEP);
ok('C05 close-step not in first arbitration', r7.selected === 'box-b' && r7.record.ok);
ok('C05 next window promoted start=102', L7.windowStart() === 102 && L7.candidateIds().join() === 'box-a');
ok('C05 next window not ready at 103', L7.arbitrate(103, 103 * STEP).record === null);
let r7b = L7.arbitrate(104, 104 * STEP); // ready, but cooldown from 102 active
ok('C05 next window blocked by cooldown', r7b.selected === 'box-a' && !r7b.record.ok &&
  r7b.record.reason === 'global-cooldown');
// --- C05 arbitration timing: late arbitration delay recorded ---
let L8 = new SettlementLedger();
L8.enter('box-a'); L8.collectCandidate('box-a', 100);
let r8 = L8.arbitrate(105, 105 * STEP);
ok('C05 late arbitration delay=5 settle-time cooldown',
  r8.delaySteps === 5 && Math.abs(L8.cooldownRemainingMs(105 * STEP) - 650) < 1e-9);
// --- C05 cooldown overlap: window closes during cooldown ---
let L9 = new SettlementLedger();
L9.enter('first'); L9.trySettle('first', 0, 0); // cooldown until 650ms (step39)
L9.enter('box-b'); L9.collectCandidate('box-b', 10);
L9.enter('box-a'); L9.collectCandidate('box-a', 11);
let r9 = L9.arbitrate(12, 12 * STEP);
ok('C05 cooldown-overlap settles nobody', r9.selected === 'box-a' && !r9.record.ok &&
  r9.record.reason === 'global-cooldown' && L9.countOf('box-a') === 0 && L9.countOf('box-b') === 0);
ok('C05 cooldown-overlap no new cooldown',
  Math.abs(L9.cooldownRemainingMs(12 * STEP) - (650 - 12 * STEP)) < 1e-9);
ok('C05 cooldown-overlap no补结 after expiry',
  !L9.trySettle('box-a', 50, 50 * STEP).ok && !L9.trySettle('box-b', 50, 50 * STEP).ok);
L9.exit('box-a'); L9.enter('box-a');
ok('C05 cooldown-overlap exit+re-enter settles', L9.trySettle('box-a', 51, 51 * STEP).ok);
// window straddling cooldown expiry: arbitrate exactly at expiry succeeds
let L10 = new SettlementLedger();
L10.enter('first'); L10.trySettle('first', 0, 0);
L10.enter('box-a'); L10.collectCandidate('box-a', 37);
L10.enter('box-b'); L10.collectCandidate('box-b', 38);
let r10 = L10.arbitrate(39, 39 * STEP); // 39*16.667=650ms exactly
ok('C05 arbitrate at cooldown expiry settles', r10.record.ok && r10.selected === 'box-a');
// exit removes candidate from window and next-window queue
let L11 = new SettlementLedger();
L11.enter('box-a'); L11.collectCandidate('box-a', 100);
L11.enter('box-b'); L11.collectCandidate('box-b', 102);
L11.exit('box-b');
ok('C05 exit removes queued candidate', L11.nextCandidateIds().length === 0);

// --- accumulator: truncation vs MAX_SUB drop recorded separately ---
let p1 = planFixedSteps(0, 0.5, 1 / 60, 4); // dt 0.5 capped at 0.25
ok('dt>0.25 truncated 250ms', Math.abs(p1.truncatedMs - 250) < 1e-9);
ok('dt cap then MAX_SUB drops remainder', p1.steps === 4 && p1.droppedMs > 180 && p1.remainderSec === 0);
let p2 = planFixedSteps(0, 1 / 60, 1 / 60, 4);
ok('normal dt one step no loss', p2.steps === 1 && p2.truncatedMs === 0 && p2.droppedMs === 0);
let p3 = planFixedSteps(0, 0.1, 1 / 60, 4); // 6 steps worth, max 4
ok('MAX_SUB drop without truncation', p3.steps === 4 && p3.truncatedMs === 0 &&
  Math.abs(p3.droppedMs - (0.1 - 4 / 60) * 1000) < 1e-9);
let p4 = planFixedSteps(0.01, 0.01, 1 / 60, 4);
ok('accumulator remainder kept', p4.steps === 1 && Math.abs(p4.remainderSec - (0.02 - 1 / 60)) < 1e-12);


console.log(`NODE-TESTED settlement-ledger pass=${pass} fail=${fail}`);
console.log('NOTE: Node logic only; C01-C10 remain UNVERIFIED until Creator/Bullet run.');
process.exit(fail === 0 ? 0 : 1);
