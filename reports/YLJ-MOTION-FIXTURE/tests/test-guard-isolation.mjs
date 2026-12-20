// Report40 sec2.4 E2 guard isolation: REAL guardSupportVel calls per
// candidate (defaults = current lines; candidate params injection
// only). Raw magnitude copied before any guard call. E2 only.
import { guardSupportVel, evaluateSupportGuard, guardCandidateVerdicts }
  from '../assets/scripts/l1/L1Core.ts';
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
const VMAX = 1.2; // platform profile vmax in fixture queues
function runGroup(name, captureStep, legal, pseudo, candidates,
    candArgs, extreme = []) {
  const samples = [];
  const all = [...legal.map(m => ['legal', m]),
    ...pseudo.map(m => ['pseudo', m]),
    ...extreme.map(m => ['extreme', m])];
  for (const [label, mag] of all) {
    const raw = { x: mag, z: 0 }; // locked before guard calls
    const ev = evaluateSupportGuard('Platform', { ...raw }, VMAX, captureStep);
    const rejectedByCandidate = candArgs.map(([w, mm]) =>
      guardSupportVel({ ...raw }, VMAX, captureStep, w, mm).rejected);
    samples.push({ label, mag, guardEvaluated: ev.guardEvaluated,
      rejectedByCandidate });
    console.log(`[GUARD-ISO] ${name} label=${label} mag=${mag} vmax=${VMAX} captureStep=${captureStep} guardEvaluated=${ev.guardEvaluated} currentRejected=${ev.guardRejected} reason=${ev.reason} eventType=${ev.eventType} writeBlocked=${ev.supportVelWriteBlocked} blockedBy=${ev.supportVelWriteBlockedBy} rejectedByCandidate=${JSON.stringify(rejectedByCandidate)}`);
  }
  const v = guardCandidateVerdicts(samples, candidates);
  for (const r of v.rows)
    console.log(`[GUARD-ISO] ${name} candidate T=${r.T} legalFalseReject=${r.legalFalseReject} pseudoAbove=${r.pseudoAboveIntercepted}/${r.pseudoAboveCount} atOrBelowRejected=${r.pseudoAtOrBelowRejected} allEvaluated=${r.allEvaluated} feasible=${r.feasible}`);
  console.log(`[GUARD-ISO] ${name} distinguishable=${v.distinguishable} recommended=${v.recommended} stopReason=${v.stopReason}`);
  return { samples, v };
}
// Window line: captureStep<2, mags <= vmax so magnitude line inert.
const win = runGroup('window', 1, [0, 0.005, 0.010],
  [0.030, 0.050, 0.080, 0.100, 0.150], [0.01, 0.05, 0.10],
  [[0.01, 0.5], [0.05, 0.5], [0.10, 0.5]]);
ok('window all guardEvaluated', win.samples.every(s => s.guardEvaluated));
ok('window legal zero false reject all candidates',
  win.v.rows.every(r => r.legalFalseReject === 0));
ok('window patterns 5/3/1 distinguishable', win.v.distinguishable
  && win.v.rows.map(r => r.pseudoAboveCount).join() === '5,3,1');
ok('window all feasible, widest recommended 0.10',
  win.v.rows.every(r => r.feasible) && win.v.recommended === 0.10);
ok('window equal-to-T not rejected (0.050@0.05, 0.100@0.10)',
  win.samples.find(s => s.mag === 0.05).rejectedByCandidate[1] === false
  && win.samples.find(s => s.mag === 0.1).rejectedByCandidate[2] === false);
// Magnitude line: captureStep>=2, offsets from vmax.
const offs = [0.20, 0.30, 0.40, 0.50, 0.75, 1.00, 1.50];
const mag = runGroup('magnitude', 5, [0.5 * VMAX, VMAX],
  offs.map(o => VMAX + o), [0.3, 0.5, 1.0].map(o => VMAX + o),
  [[0.01, 0.3], [0.01, 0.5], [0.01, 1.0]], [10 * VMAX]);
ok('magnitude all guardEvaluated incl extreme',
  mag.samples.every(s => s.guardEvaluated));
ok('magnitude legal zero false reject', mag.v.rows.every(r => r.legalFalseReject === 0));
ok('magnitude patterns 5/3/1 distinguishable', mag.v.distinguishable
  && mag.v.rows.map(r => r.pseudoAboveCount).join() === '5,3,1');
ok('magnitude all feasible, widest recommended vmax+1.0',
  mag.v.rows.every(r => r.feasible)
  && Math.abs(mag.v.recommended - (VMAX + 1.0)) < 1e-12);
ok('magnitude equal-to-T not rejected (+0.30/+0.50/+1.00)',
  mag.samples.filter(s => s.label === 'pseudo')[1].rejectedByCandidate[0] === false
  && mag.samples.filter(s => s.label === 'pseudo')[3].rejectedByCandidate[1] === false
  && mag.samples.filter(s => s.label === 'pseudo')[5].rejectedByCandidate[2] === false);
ok('extreme >=10vmax rejected by current guard (sanity only)',
  guardSupportVel({ x: 10 * VMAX, z: 0 }, VMAX, 5).rejected === true);
// Negative controls: verdict logic must stop, not hard-pick.
const ind = guardCandidateVerdicts(
  [{ label: 'legal', mag: 0, guardEvaluated: true, rejectedByCandidate: [false, false] },
   { label: 'pseudo', mag: 9, guardEvaluated: true, rejectedByCandidate: [true, true] }],
  [0.01, 0.05]);
ok('NEG indistinguishable stops recommendation',
  ind.recommended === null && ind.stopReason === 'candidates-indistinguishable');
const noEv = guardCandidateVerdicts(
  [{ label: 'legal', mag: 0, guardEvaluated: false, rejectedByCandidate: [false] },
   { label: 'pseudo', mag: 0.03, guardEvaluated: true, rejectedByCandidate: [true] }],
  [0.01]);
ok('NEG guardEvaluated=false infeasible', noEv.recommended === null
  && noEv.rows[0].feasible === false);
const falseRej = guardCandidateVerdicts(
  [{ label: 'legal', mag: 0.02, guardEvaluated: true, rejectedByCandidate: [true] },
   { label: 'pseudo', mag: 0.03, guardEvaluated: true, rejectedByCandidate: [true] }],
  [0.01]);
ok('NEG legal false reject infeasible', falseRej.recommended === null);
console.log(`\nGUARD-ISO E2 RESULT: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
