// D1-PROTOTYPE-18 isolated statistics-logic boundary tests (Node only;
// NOT Creator/Bullet evidence). Run: node tests/stats-check-test.mjs
import { settleAbandoned, checkFinalStats } from '../assets/scripts/StatsCheck.ts';
const FIXED = 1 / 60;
let pass = 0, fail = 0;
const ok = (n, c, extra='') => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n, extra); };
const base = (over={}) => checkFinalStats({ simStep: 600, fixed: FIXED,
  stepCallCount: 600, syncCallCount: 600, emitCallCount: 600,
  droppedTime: 0, abandonedTime: 0, accumulatorRemainder: 0.001,
  lastSyncSeq: 1798, lastStepSeq: 1799, lastEmitSeq: 1800, ...over });

// 1 normal end, remainder < FIXED
let s1 = settleAbandoned(0.001, FIXED);
ok('1 normal remainder', s1.abandonedSteps===0 && s1.remainder===0.001 && base().ok, JSON.stringify(s1));
// 2 exactly one whole FIXED left
let s2 = settleAbandoned(FIXED + 0.002, FIXED);
ok('2 one whole step abandoned', s2.abandonedSteps===1 && Math.abs(s2.remainder-0.002)<1e-12 &&
  base({droppedTime:s2.abandoned, abandonedTime:s2.abandoned, accumulatorRemainder:s2.remainder}).ok, JSON.stringify(s2));
// 3 multiple whole FIXED left
let s3 = settleAbandoned(3*FIXED + 0.001, FIXED);
ok('3 multiple steps abandoned', s3.abandonedSteps===3 && s3.remainder>=0 && s3.remainder<FIXED &&
  base({droppedTime:s3.abandoned, abandonedTime:s3.abandoned, accumulatorRemainder:s3.remainder}).ok, JSON.stringify(s3));
// 4 float boundary near FIXED: hair below counts whole, remainder not negative;
//    genuinely below (FIXED-1e-7) stays remainder
let s4a = settleAbandoned(FIXED - 5e-10, FIXED);
let s4b = settleAbandoned(FIXED - 1e-7, FIXED);
let s4c = settleAbandoned(2*FIXED - 5e-10, FIXED);
ok('4 float boundary', s4a.abandonedSteps===1 && s4a.remainder===0 &&
  s4b.abandonedSteps===0 && s4b.remainder>0 && s4b.remainder<FIXED &&
  s4c.abandonedSteps===2 && s4c.remainder>=0 && s4c.remainder<FIXED,
  JSON.stringify({s4a,s4b,s4c}));
// 5 count mismatch must WARNING (ok=false)
let r5 = base({ stepCallCount: 599 });
ok('5 count mismatch WARNING', !r5.ok && r5.problems.some(p=>p.includes('stepCallCount')), r5.problems.join(';'));
// 6 abandoned > dropped must WARNING; also NaN must WARNING
let r6 = base({ droppedTime: FIXED, abandonedTime: 2*FIXED });
let r6b = base({ droppedTime: NaN });
ok('6 abandoned>dropped WARNING', !r6.ok && r6.problems.some(p=>p.includes('dropped>=abandoned')), r6.problems.join(';'));
ok('6b NaN WARNING', !r6b.ok && r6b.problems.some(p=>p.includes('finite')), r6b.problems.join(';'));
console.log(`pass=${pass} fail=${fail} (18 stats boundary, Node logic only)`);
process.exit(fail ? 1 : 0);
