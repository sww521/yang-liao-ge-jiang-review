import { MotionCPrime, validateLedger, DEFAULT_CONFIG } from '../src/MotionCPrime.ts';
let pass = 0, fail = 0; const fails = [];
const t = (name, cond) => { if (cond) pass++; else { fail++; fails.push(name); } };
const mk = () => new MotionCPrime('run1', 'cfg1');
// 状态仲裁
{ const c = mk(); t('burst-ok', c.requestIntent('Burst', { grounded: true, cooldownReady: true }).ok);
  t('brace-in-burst-reject', !c.requestIntent('Brace').ok); }
{ const c = mk(); t('air-burst-reject', !c.requestIntent('Burst', { grounded: false, cooldownReady: true }).ok);
  t('cooldown-reject', !c.requestIntent('Burst', { grounded: true, cooldownReady: false }).ok); }
{ const c = mk(); c.requestIntent('Recover'); t('recover-no-burst', !c.requestIntent('Burst', { grounded: true, cooldownReady: true }).ok); }
{ const c = mk(); c.requestIntent('Brace'); t('burst-in-brace-reject', !c.requestIntent('Burst', { grounded: true, cooldownReady: true }).ok); }
// 唯一 target/输出/writer
{ const c = mk(); const e = c.step({ physicsStep: 1, inputVec: { x: 1, y: 0 }, velReal: { x: 0, y: 0 } });
  t('unique-writer', e.writerId === 'cprime-controller'); t('target-speed', Math.abs(e.target.x - 4) < 1e-9);
  t('cap-applied', e.capApplied && Math.hypot(e.output.x, e.output.y) <= 30 + 1e-9);
  let threw = false; try { c.step({ physicsStep: 1, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 } }); } catch { threw = true; }
  t('duplicate-step-sealed', threw && c.sealed && c.ledger.length === 1); }
// 外部直写封存不清零
{ const c = mk(); c.step({ physicsStep: 1, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 } });
  t('external-write-reject', c.tryExternalWrite('burst-script') === false && c.sealed && c.ledger.length === 1); }
// 源登记负例
{ const c = mk();
  t('dup-source', c.registerSource({ sourceId: 'a', type: 'impulse', dir: { x: 1, y: 0 }, mag: 3, ttlSteps: 10, step: 1 }).ok
    && !c.registerSource({ sourceId: 'a', type: 'impulse', dir: { x: 1, y: 0 }, mag: 3, ttlSteps: 10, step: 1 }).ok);
  t('nan-mag-reject', !c.registerSource({ sourceId: 'b', type: 'impulse', dir: { x: 1, y: 0 }, mag: NaN, ttlSteps: 10, step: 1 }).ok);
  t('zero-dir-reject', !c.registerSource({ sourceId: 'c', type: 'impulse', dir: { x: 0, y: 0 }, mag: 3, ttlSteps: 10, step: 1 }).ok);
  t('single-cap-clamp', c.registerSource({ sourceId: 'd', type: 'impulse', dir: { x: 1, y: 0 }, mag: 99, ttlSteps: 10, step: 1 }).ok
    && c.sources.find(s => s.sourceId === 'd').mag === DEFAULT_CONFIG.singleSourceCap); }
// 多源合成/相消/组上限/确定性
{ const build = (order) => { const c = mk();
    for (const id of order) c.registerSource({ sourceId: id, type: 'continuous', group: 'g', dir: { x: 1, y: 0 }, mag: 6, ttlSteps: 100, step: 1 });
    return c.step({ physicsStep: 1, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 } }); };
  const e1 = build(['a', 'b']), e2 = build(['b', 'a']);
  t('group-cap', Math.abs(e1.externalNet.x - DEFAULT_CONFIG.groupCap) < 1e-9);
  t('deterministic-order', JSON.stringify(e1.contributions.map(c => c.sourceId)) === JSON.stringify(e2.contributions.map(c => c.sourceId))); }
{ const c = mk();
  c.registerSource({ sourceId: 'a', type: 'impulse', dir: { x: 1, y: 0 }, mag: 3, ttlSteps: 100, step: 1 });
  c.registerSource({ sourceId: 'b', type: 'impulse', dir: { x: -1, y: 0 }, mag: 3, ttlSteps: 100, step: 1 });
  const e = c.step({ physicsStep: 1, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 } });
  t('near-cancel-zero', e.externalNet.x === 0 && e.externalNet.y === 0); }
// superseded 真实替换
{ const c = mk();
  c.registerSource({ sourceId: 'a', type: 'impulse', dir: { x: 1, y: 0 }, mag: 3, ttlSteps: 100, step: 1 });
  t('supersede-ok', c.registerSource({ sourceId: 'b', type: 'impulse', dir: { x: 0, y: 1 }, mag: 3, ttlSteps: 100, step: 2, supersedes: 'a' }).ok);
  const a = c.sources.find(s => s.sourceId === 'a');
  t('superseded-terminal', a.status === 'superseded' && a.supersededBy === 'b');
  const e = c.step({ physicsStep: 1, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 } });
  t('superseded-no-contrib', !e.contributions.some(x => x.sourceId === 'a'));
  t('supersede-missing-reject', !c.registerSource({ sourceId: 'c', type: 'impulse', dir: { x: 1, y: 0 }, mag: 1, ttlSteps: 9, step: 3, supersedes: 'nope' }).ok); }
// 注销淡出/零权重/TTL过期/顺延有限
{ const c = mk();
  c.registerSource({ sourceId: 'a', type: 'continuous', dir: { x: 1, y: 0 }, mag: 3, ttlSteps: 100, step: 0 });
  c.cancelSource('a');
  for (let i = 1; i <= 5; i++) c.step({ physicsStep: i, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 } });
  t('fade-completed', c.sources[0].status === 'completed' && c.sources[0].weight === 0); }
{ const c = mk();
  c.registerSource({ sourceId: 'z', type: 'impulse', dir: { x: 1, y: 0 }, mag: 0, ttlSteps: 10, step: 0 });
  t('zero-weight-cancelled', c.sources[0].status === 'cancelled'); }
{ const c = mk();
  c.registerSource({ sourceId: 'a', type: 'impulse', dir: { x: 1, y: 0 }, mag: 3, ttlSteps: 2, step: 0 });
  for (let i = 1; i <= 4; i++) c.step({ physicsStep: i, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 } });
  t('ttl-expired', c.sources[0].status === 'expired'); }
// Guard 伪源
{ const c = mk();
  t('guard-register', c.setGuard({ x: -1, y: 0 }, 3, 0).ok);
  t('guard-dup-reject', !c.setGuard({ x: -1, y: 0 }, 3, 0).ok);
  c.clearGuard();
  for (let i = 1; i <= 5; i++) c.step({ physicsStep: i, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 } });
  t('guard-terminal', c.sources[0].status === 'completed'); }
// 外部权威调制：err∥ 降档
{ const plain = mk(); const e0 = plain.step({ physicsStep: 1, inputVec: { x: 1, y: 0 }, velReal: { x: 10, y: 0 } });
  const c = mk(); c.registerSource({ sourceId: 'a', type: 'impulse', dir: { x: 1, y: 0 }, mag: 3, ttlSteps: 100, step: 0 });
  const e1 = c.step({ physicsStep: 1, inputVec: { x: 1, y: 0 }, velReal: { x: 10, y: 0 } });
  t('external-authority-lower', Math.abs(e1.output.x) < Math.abs(e0.output.x)); }
// 账本完整性正例 + 负例（真实 validateLedger 主入口）
{ const c = mk();
  c.registerSource({ sourceId: 'a', type: 'impulse', dir: { x: 1, y: 0 }, mag: 3, ttlSteps: 1, step: 0 });
  for (let i = 1; i <= 3; i++) c.step({ physicsStep: i, inputVec: { x: 1, y: 0 }, velReal: { x: 0, y: 0 } });
  const sum = c.summary();
  t('ledger-complete', validateLedger(c.ledger, c.sources, sum, c.eventBundle()).complete);
  const clone = () => JSON.parse(JSON.stringify({ e: c.ledger, s: c.sources, sum, b: c.eventBundle() }));
  let v = clone(); v.e[0].writerId = ''; t('neg-missing-writer', !validateLedger(v.e, v.s, v.sum, v.b).complete);
  v = clone(); v.e[1].seq = 99; t('neg-seq-gap', !validateLedger(v.e, v.s, v.sum, v.b).complete);
  v = clone(); v.e.push({ ...v.e[0], seq: 4 }); v.sum.entries = 4; t('neg-dup-step', !validateLedger(v.e, v.s, v.sum, v.b).complete);
  v = clone(); v.s[0].status = 'active'; v.sum.terminal = 0; t('neg-no-terminal', !validateLedger(v.e, v.s, v.sum, v.b).complete);
  v = clone(); v.s[0].status = 'superseded'; v.s[0].supersededBy = 'ghost'; t('neg-supersededBy', !validateLedger(v.e, v.s, v.sum, v.b).complete);
  v = clone(); v.sum.entries = 999; t('neg-summary', !validateLedger(v.e, v.s, v.sum, v.b).complete);
  v = clone(); v.e[0].externalNet.x += 1; t('neg-recompute', !validateLedger(v.e, v.s, v.sum, v.b).complete);
  v = clone(); delete v.e[0].runId; t('neg-missing-runId', !validateLedger(v.e, v.s, v.sum, v.b).complete);
  v = clone(); v.e[0].output.x = NaN; t('neg-nan-output', !validateLedger(v.e, v.s, v.sum, v.b).complete); }
// runId 隔离：两实例互不污染
{ const a = new MotionCPrime('rA', 'cfg1'), b = new MotionCPrime('rB', 'cfg1');
  a.registerSource({ sourceId: 'x', type: 'impulse', dir: { x: 1, y: 0 }, mag: 3, ttlSteps: 9, step: 0 });
  t('run-isolation', b.sources.length === 0 && a.sources[0].runId === 'rA'); }
// 性能冒烟：100 源 × 1000 步
{ const c = mk();
  for (let i = 0; i < 100; i++) c.registerSource({ sourceId: 's' + i, type: 'continuous', group: 'g' + (i % 5), dir: { x: 1, y: i / 100 }, mag: 1, ttlSteps: 100000, step: 0 });
  const t0 = Date.now();
  for (let i = 1; i <= 1000; i++) c.step({ physicsStep: i, inputVec: { x: 1, y: 0 }, velReal: { x: 0, y: 0 } });
  const ms = Date.now() - t0;
  console.log('perf 100src x1000step ms=' + ms);
  t('perf-smoke', ms < 5000 && c.ledger.length === 1000); }

// ===== 报告70集中修正：Guard/来源事件账本、validateLedger严格化、封存状态机 =====
const bundleOf=(c)=>JSON.parse(JSON.stringify({e:c.ledger,s:c.sources,sum:c.summary(),b:c.eventBundle()}));
const valid=(v)=>validateLedger(v.e,v.s,v.sum,v.b).complete;
// Guard 独立生命周期正例：登记/生效/采样/注销/淡出/终态 + 替换
{ const c=mk(); c.setGuard({x:-1,y:0},3,0);
  c.step({physicsStep:1,inputVec:{x:1,y:0},velReal:{x:0,y:0}});
  c.replaceGuard({x:0,y:-1},2,1);
  c.step({physicsStep:2,inputVec:{x:1,y:0},velReal:{x:0,y:0}});
  c.clearGuard(2);
  for(let i=3;i<=6;i++) c.step({physicsStep:i,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  const types=c.guardEvents.map(e=>e.type);
  t('r70-guard-events',['guard-register','guard-activate','guard-sample','guard-supersede','guard-clear','guard-fade-create','guard-fade-end','guard-terminal'].every(x=>types.includes(x)));
  t('r70-guard-ledger-valid',valid(bundleOf(c)));
  let v=bundleOf(c); v.b.guardEvents=v.b.guardEvents.filter(e=>e.type!=='guard-clear'); v.sum.guardEvents=v.b.guardEvents.length;
  t('r70-neg-guard-clear-missing-seq',!valid(v));
  v=bundleOf(c); const ge=v.b.guardEvents.find(e=>e.type==='guard-supersede'); ge.data.supersededBy='ghost';
  t('r70-neg-guard-supersede-ghost',!valid(v));
  v=bundleOf(c); v.b.guardEvents[0].epochId='other'; t('r70-neg-guard-epoch',!valid(v));
  v=bundleOf(c); v.b.guards[0].state='active'; v.sum.guardTerminal--; t('r70-neg-guard-no-terminal',!valid(v)); }
// 来源逐源账本：刷新/替换/淡出/零权重 + 负例
{ const c=mk();
  c.registerSource({sourceId:'a',type:'continuous',dir:{x:1,y:0},mag:3,ttlSteps:100,step:0});
  t('r70-refresh',c.refreshSource('a',100,0).ok);
  c.step({physicsStep:1,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  c.registerSource({sourceId:'b',type:'impulse',dir:{x:0,y:1},mag:2,ttlSteps:100,step:1,supersedes:'a'});
  c.cancelSource('b');
  for(let i=2;i<=5;i++) c.step({physicsStep:i,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r70-source-ledger-valid',valid(bundleOf(c)));
  let v=bundleOf(c); v.b.sourceEvents=v.b.sourceEvents.filter(e=>!(e.type==='source-replace')); v.sum.sourceEvents=v.b.sourceEvents.length; v.sum.replaces=0;
  t('r70-neg-replace-event-missing',!valid(v));
  v=bundleOf(c); delete v.e[0].contributions; t('r70-neg-contributions-missing',!valid(v));
  v=bundleOf(c); v.e[0].contributions=null; t('r70-neg-contributions-null',!valid(v));
  v=bundleOf(c); v.e[0].complete=false; t('r70-neg-complete-false',!valid(v));
  v=bundleOf(c); delete v.e[0].complete; t('r70-neg-complete-missing',!valid(v));
  v=bundleOf(c); v.e[0].runId='other'; t('r70-neg-entry-run',!valid(v));
  v=bundleOf(c); v.e[0].configVersion='other'; t('r70-neg-entry-cfg',!valid(v));
  v=bundleOf(c); if(v.e[0].contributions[0]) v.e[0].contributions[0].sourceId='ghost'; t('r70-neg-contrib-ghost',!valid(v));
  v=bundleOf(c); delete v.sum.sourceEvents; t('r70-neg-summary-field',!valid(v));
  v=bundleOf(c); v.sum.contributions+=1; t('r70-neg-summary-count',!valid(v));
  v=bundleOf(c); t('r70-neg-events-missing',!validateLedger(v.e,v.s,v.sum).complete);
  v=bundleOf(c); const te=v.b.sourceEvents.find(e=>e.type==='source-terminal'&&e.sourceId==='b');
  v.b.sourceEvents.push({eventSeq:v.b.sourceEvents.length+1,type:'source-contribution',sourceId:'b',runId:'run1',configVersion:'cfg1',epochId:v.e[0].epochId,physicsStep:9,data:{}});
  v.sum.sourceEvents=v.b.sourceEvents.length; t('r70-neg-contrib-after-terminal',!valid(v)); }
// 封存状态机
{ const c=mk(); c.step({physicsStep:1,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  c.tryExternalWrite('x');
  t('r70-seal-complete',c.sealState==='fail-sealed'&&c.sealed&&c.ledger.length===1&&!!c.sealEvidence);
  t('r70-seal-can-new-run',c.canStartNewRun()); }
{ const c=mk();
  const st=c.sealWithEvidence('boom',{runId:'run1'});
  t('r70-seal-incomplete',st==='fail-seal-incomplete'&&!c.canStartNewRun());
  t('r70-seal-incomplete-no-overwrite',c.sealWithEvidence('boom2',null)==='fail-seal-incomplete'&&c.sealReason==='boom'); }

console.log(`test-cprime: ${pass} pass, ${fail} fail` + (fails.length ? ' FAILS=' + fails.join(',') : ''));
process.exit(fail ? 1 : 0);
