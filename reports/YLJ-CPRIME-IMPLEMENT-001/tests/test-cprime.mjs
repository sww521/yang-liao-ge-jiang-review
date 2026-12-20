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
  t('guard-terminal', c.guards[0].state === 'completed' && c.sources.length===0); } // r71分账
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
  t('r70-seal-complete',c.sealState==='fail-seal-incomplete'&&c.sealed&&c.ledger.length===1&&!!c.sealEvidence&&c.sealEvidence.persistenceVerified===false); // r72无真实持久化不得fail-sealed
  t('r70-seal-can-new-run',!c.canStartNewRun()&&!c.authorizeNewRun({approved:true,reviewer:'chatgpt',prevRunId:'run1'})&&!c.canStartNewRun()); } // r72 incomplete禁新run
{ const c=mk();
  const st=c.sealWithEvidence('boom',{runId:'run1'});
  t('r70-seal-incomplete',st==='fail-seal-incomplete'&&!c.canStartNewRun());
  t('r70-seal-incomplete-no-overwrite',c.sealWithEvidence('boom2',null)==='fail-seal-incomplete'&&c.sealReason==='boom'); }

// ===== 报告71第二轮：分账/四事件链/配置采样对账/封存六证据 =====
const guardScenario=()=>{const c=mk();c.setGuard({x:-1,y:0},3,0);
  c.step({physicsStep:1,inputVec:{x:1,y:0},velReal:{x:0,y:0}});
  c.replaceGuard({x:0,y:-1},2,1);
  for(let i=2;i<=5;i++)c.step({physicsStep:i,inputVec:{x:0,y:0},velReal:{x:0,y:0}});return c;};
{ const c=guardScenario();
  t('r71-G05-replace-chain-valid',valid(bundleOf(c)));
  t('r71-G-split-ledger',c.sources.length===0&&c.guards.length===2);
  const mut=(name,fn)=>{const v=bundleOf(c);fn(v);t(name,!valid(v));};
  mut('r71-G08-no-new-clear',v=>{v.b.guardEvents=v.b.guardEvents.filter(e=>!(e.type==='guard-clear'));v.sum.guardEvents=v.b.guardEvents.length;});
  mut('r71-G09-no-new-fade-create',v=>{v.b.guardEvents=v.b.guardEvents.filter(e=>!(e.type==='guard-fade-create'));v.sum.guardEvents=v.b.guardEvents.length;});
  mut('r71-G10-no-old-fade-end',v=>{v.b.guardEvents=v.b.guardEvents.filter(e=>!(e.type==='guard-fade-end'&&e.data?.endReason==='superseded'));v.sum.guardEvents=v.b.guardEvents.length;});
  mut('r71-G11-backref-clear',v=>{v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.supersededByClearEventSeq=999;});
  mut('r71-G12-backref-fade',v=>{v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.supersededByFadeCreateEventSeq=999;});
  mut('r71-G13-supersedes-wrong',v=>{v.b.guardEvents.find(e=>e.type==='guard-clear'&&e.data?.supersedesGuardId).data.supersedesGuardId='ghost';});
  mut('r71-G14-supersedes-fade-ghost',v=>{v.b.guardEvents.find(e=>e.type==='guard-fade-create'&&e.data?.supersedesFadeItemId).data.supersedesFadeItemId='ghost';});
  mut('r71-G15-register-late',v=>{v.b.guardEvents.filter(e=>e.type==='guard-register')[1].data.registerStep=99;});
  mut('r71-G17-cover-step',v=>{v.b.guardEvents.find(e=>e.type==='guard-fade-create'&&e.data?.supersedesFadeItemId).physicsStep=9;});
  mut('r71-G18-cross-run',v=>{v.b.guardEvents[0].runId='other';});
  mut('r71-G19-cross-epoch',v=>{v.b.guardEvents[0].epochId='other';});
  mut('r71-G20-seq-dup',v=>{v.b.guardEvents[1].eventSeq=v.b.guardEvents[0].eventSeq;});
  mut('r71-G22-fade-end-dup',v=>{const e=v.b.guardEvents.find(x=>x.type==='guard-fade-end');v.b.guardEvents.push({...e,eventSeq:v.b.guardEvents.length+1});v.sum.guardEvents=v.b.guardEvents.length;});
  mut('r71-L03-no-fade-config',v=>{v.b.fadeConfigRegistry=[];v.sum.fadeConfigRegistry=0;});
  mut('r71-L06-no-guard-fade-items',v=>{delete v.b.guardFadeItems;});
  mut('r71-L24-summary-mismatch',v=>{v.sum.fadeItems=99;});
}
const sourceScenario=()=>{const c=mk();
  c.registerSource({sourceId:'a',type:'continuous',dir:{x:1,y:0},mag:3,ttlSteps:100,step:0});
  c.step({physicsStep:1,inputVec:{x:0,y:0},velReal:{x:0,y:0}});c.cancelSource('a');
  for(let i=2;i<=5;i++)c.step({physicsStep:i,inputVec:{x:0,y:0},velReal:{x:0,y:0}});return c;};
{ const c=sourceScenario();
  t('r71-S04-fade-item-valid',valid(bundleOf(c))&&c.fadeItems.length===1&&c.fadeItems[0].actualEndStep===c.fadeItems[0].plannedEndStep);
  const mut=(name,fn)=>{const v=bundleOf(c);fn(v);t(name,!valid(v));};
  mut('r71-S09-config-missing',v=>{v.b.fadeConfigRegistry=[];v.sum.fadeConfigRegistry=0;});
  mut('r71-S10-config-run',v=>{v.b.fadeConfigRegistry[0].runId='other';});
  mut('r71-S12-sample-missing',v=>{v.b.sourceWeightSamples=v.b.sourceWeightSamples.filter(x=>x.sampleReason!=='before-clear');v.sum.sourceWeightSamples=v.b.sourceWeightSamples.length;});
  mut('r71-S13-sample-wrong-owner',v=>{v.b.sourceWeightSamples.find(x=>x.sampleReason==='before-clear').ownerId='ghost';});
  mut('r71-S15-fade-item-dup',v=>{v.b.fadeItems.push({...v.b.fadeItems[0]});v.sum.fadeItems=2;v.sum.fadeCreated=2;v.sum.fadeEnded=2;});
  mut('r71-S17-fade-item-missing',v=>{v.b.fadeItems=[];v.sum.fadeItems=0;v.sum.fadeCreated=0;v.sum.fadeEnded=0;});
  mut('r71-S19-fade-item-wrong-owner',v=>{v.b.fadeItems[0].ownerId='ghost';});
  mut('r71-S20-planned-wrong',v=>{v.b.fadeItems[0].plannedEndStep+=1;});
  mut('r71-S21-final-weight',v=>{v.b.fadeItems[0].finalWeight=0.5;});
  mut('r71-L01-no-source-events',v=>{delete v.b.sourceEvents;});
  mut('r71-L04-no-samples',v=>{delete v.b.sourceWeightSamples;});
  mut('r71-L05-no-fade-items',v=>{delete v.b.fadeItems;});
  mut('r71-L17-sample-mismatch',v=>{v.b.sourceWeightSamples.find(x=>x.sampleReason==='before-clear').weight=0;});
  mut('r71-L19-expected-tamper',v=>{v.b.sourceEvents.find(e=>e.type==='source-cancel').data.fadeCreateExpected=0;});
}
// 封存六证据
{ const c=mk();c.step({physicsStep:1,inputVec:{x:0,y:0},velReal:{x:0,y:0}});c.tryExternalWrite('x');
  t('r71-F02-six-evidence',c.sealState==='fail-seal-incomplete'&&c.sealEvidence.evidenceItems.length===6&&c.sealEvidenceItems.every(x=>!x.complete&&!x.readbackVerified)); // r72六项逐项未验证
  t('r71-F16-no-auth-no-new-run',!c.canStartNewRun());
  t('r71-F17-auth-new-run',!c.authorizeNewRun({approved:true,reviewer:'chatgpt',prevRunId:'run1'})&&!c.canStartNewRun()); } // r72 incomplete+授权仍禁
{ const c=mk();c.step({physicsStep:1,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  const ev={runId:'run1',configVersion:'cfg1',physicsStep:1,intent:'Move',target:{x:0,y:0},output:{x:0,y:0},writerId:'w',sources:[],guards:[],ledgerComplete:false,lastEventSeq:0,failReason:'boom',evidenceItems:[]};
  t('r71-F04-ledger-incomplete-not-sealed',c.sealWithEvidence('boom',ev)==='fail-seal-incomplete'&&!c.canStartNewRun()); }
{ const c=mk();const ev={runId:'run1',configVersion:'cfg1',physicsStep:0,target:null,output:{x:0,y:0},writerId:'w',sources:[],guards:[],ledgerComplete:true,lastEventSeq:0,failReason:'boom',evidenceItems:[]};
  t('r71-F05-no-target-incomplete',c.sealWithEvidence('boom',ev)==='fail-seal-incomplete'); }


// ===== 报告72第三轮：封存不自证/旧淡出项真实/采样严格早于/94场景补齐 =====
{ const c=sourceScenario(); const ce=c.sourceEvents.find(e=>e.type==='source-cancel');
  const sm=c.sourceWeightSamples.find(x=>x.sampleReason==='before-clear');
  t('r72-S03-sample-before-cancel',sm.eventSeq<ce.eventSeq&&sm.eventSeq===ce.eventSeq-1);
  const mut=(n,f)=>{const v=bundleOf(c);f(v);t(n,!valid(v));};
  mut('r72-S-sample-seq-equal',v=>{v.b.sourceWeightSamples.find(x=>x.sampleReason==='before-clear').eventSeq=ce.eventSeq;});
  mut('r72-S-sample-seq-late',v=>{v.b.sourceWeightSamples.find(x=>x.sampleReason==='before-clear').eventSeq=ce.eventSeq+5;});
  mut('r72-S14-sample-step-wrong',v=>{v.b.sourceWeightSamples.find(x=>x.sampleReason==='before-clear').physicsStep=99;});
  mut('r72-S-sample-epoch-wrong',v=>{v.b.sourceWeightSamples.find(x=>x.sampleReason==='before-clear').epochId='other';});
  mut('r72-S11-sample-cfg-wrong',v=>{v.b.sourceWeightSamples.find(x=>x.sampleReason==='before-clear').configVersion='other';});
  mut('r72-S23-sample-after-terminal',v=>{const x={...v.b.sourceWeightSamples[0],eventSeq:999,sampleReason:'fade'};v.b.sourceWeightSamples.push(x);v.sum.sourceWeightSamples++;});
  mut('r72-S18-fade-not-ended',v=>{v.b.fadeItems[0].actualEndStep=null;v.b.fadeItems[0].fadeEndEventSeq=null;v.sum.fadeEnded=0;});
  mut('r72-S16-extra-fade-item',v=>{v.b.fadeItems.push({...v.b.fadeItems[0],fadeItemId:'a:fade2'});v.sum.fadeItems=2;v.sum.fadeCreated=2;v.sum.fadeEnded=2;});
  mut('r72-S22-contrib-after-end',v=>{v.b.sourceEvents.push({eventSeq:v.b.sourceEvents.length+1,type:'source-contribution',sourceId:'a',runId:'run1',configVersion:'cfg1',epochId:v.e[0].epochId,physicsStep:9,data:{}});v.sum.sourceEvents++;});
  mut('r72-S24-expected-count-tamper',v=>{v.sum.fadeExpected=0;});
  mut('r72-L02-no-guard-events',v=>{delete v.b.guardEvents;});
  mut('r72-L07-run-mismatch',v=>{v.e[0].runId='other';});
  mut('r72-L08-cfg-mismatch',v=>{v.e[0].configVersion='other';});
  mut('r72-L09-epoch-mismatch',v=>{v.e[0].epochId='other';});
  mut('r72-L10-seq-dup',v=>{v.b.sourceEvents[1].eventSeq=v.b.sourceEvents[0].eventSeq;});
  mut('r72-L11-seq-gap',v=>{v.b.sourceEvents[1].eventSeq=99;});
  mut('r72-L12-event-reorder',v=>{const a=v.b.sourceEvents[0].eventSeq;v.b.sourceEvents[0].eventSeq=v.b.sourceEvents[1].eventSeq;v.b.sourceEvents[1].eventSeq=a;});
  mut('r72-L18-fade-item-mismatch',v=>{v.b.fadeItems[0].fadeItemId='ghost';});
  mut('r72-L20-contrib-terminated',v=>{v.e[v.e.length-1].contributions.push({sourceId:'a',vec:{x:1,y:0},status:'completed',kind:'source'});});
  mut('r72-L22-summary-missing-field',v=>{delete v.sum.fadeEnded;});
  mut('r72-L23-summary-type',v=>{v.sum.entries='3';});
  mut('r72-L25-summary-claims-complete',v=>{v.b.fadeItems=[];}); // summary未改仍声称1
  mut('r72-L26-incomplete-not-true',v=>{delete v.b.sourceWeightSamples;});
}
{ const c=guardScenario();
  const old=c.guards[0], neu=c.guards[1];
  const oldItem=c.guardFadeItems.find(f=>f.ownerId===old.guardId);
  t('r72-G-old-fade-item-real',!!oldItem&&oldItem.terminalReason==='superseded'&&oldItem.actualEndStep===1&&oldItem.supersedesGuardId===neu.guardId);
  const clears=c.guardEvents.filter(e=>e.type==='guard-clear');
  t('r72-G-sample-before-clear',clears.every(ce=>{const sm=c.guardWeightSamples.filter(x=>x.ownerId===ce.guardId&&x.sampleReason==='before-clear'&&x.eventSeq<ce.eventSeq).pop();return sm&&sm.eventSeq===ce.eventSeq-1;}));
  const mut=(n,f)=>{const v=bundleOf(c);f(v);t(n,!valid(v));};
  mut('r72-G-old-item-deleted',v=>{v.b.guardFadeItems=v.b.guardFadeItems.filter(f=>f.ownerId!==old.guardId);v.sum.guardFadeItems=v.b.guardFadeItems.length;});
  mut('r72-G-old-item-wrong-owner',v=>{v.b.guardFadeItems.find(f=>f.ownerId===old.guardId).ownerId=neu.guardId;});
  mut('r72-G-old-item-wrong-run',v=>{v.b.guardFadeItems.find(f=>f.ownerId===old.guardId).runId='other';});
  mut('r72-G-old-item-wrong-epoch',v=>{v.b.guardFadeItems.find(f=>f.ownerId===old.guardId).epochId='other';});
  mut('r72-G-old-item-dup',v=>{v.b.guardFadeItems.push({...v.b.guardFadeItems[0]});v.sum.guardFadeItems++;});
  mut('r72-G16-register-step-late',v=>{v.b.guardEvents.filter(e=>e.type==='guard-register')[1].physicsStep=99;v.b.guardEvents.filter(e=>e.type==='guard-register')[1].data.registerStep=99;});
  mut('r72-G21-contrib-after-terminal',v=>{v.b.guardWeightSamples.push({ownerId:old.guardId,kind:'guard',runId:'run1',configVersion:'cfg1',epochId:v.e[0].epochId,physicsStep:9,eventSeq:999,weight:1,sampleReason:'contribution'});v.sum.guardWeightSamples++;});
  mut('r72-G23-weight-after-end',v=>{v.b.guardWeightSamples.push({ownerId:neu.guardId,kind:'guard',runId:'run1',configVersion:'cfg1',epochId:v.e[0].epochId,physicsStep:9,eventSeq:999,weight:0.5,sampleReason:'fade'});v.sum.guardWeightSamples++;});
  mut('r72-G24-planned-contradiction',v=>{v.b.guardFadeItems[0].plannedEndStep+=2;});
  mut('r72-G-sample-seq-equal',v=>{const ce=v.b.guardEvents.find(e=>e.type==='guard-clear');v.b.guardWeightSamples.find(x=>x.sampleReason==='before-clear').eventSeq=ce.eventSeq;});
  mut('r72-L13-cancel-before-register',v=>{const r=v.b.guardEvents.find(e=>e.type==='guard-register');r.eventSeq=99;});
  mut('r72-L14-fade-end-before-create',v=>{const fe=v.b.guardEvents.find(e=>e.type==='guard-fade-end');fe.eventSeq=1;});
  mut('r72-L15-replace-chain-missing-one',v=>{v.b.guardEvents=v.b.guardEvents.filter(e=>!(e.type==='guard-fade-create'&&e.data?.supersedesFadeItemId));v.sum.guardEvents=v.b.guardEvents.length;});
  mut('r72-L16-replace-backref-wrong',v=>{v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.supersededByClearEventSeq=1;});
  mut('r72-L21-contrib-after-terminal',v=>{v.b.guardWeightSamples.push({ownerId:old.guardId,kind:'guard',runId:'run1',configVersion:'cfg1',epochId:v.e[0].epochId,physicsStep:9,eventSeq:998,weight:1,sampleReason:'contribution'});v.sum.guardWeightSamples++;});
}
// G/S正例补齐
{ const c=mk(); t('r72-G01-register',c.setGuard({x:-1,y:0},3,0).ok&&c.guards[0].state==='active');
  t('r72-G02-activate',c.guardEvents.some(e=>e.type==='guard-activate'));
  c.clearGuard(0); for(let i=1;i<=4;i++)c.step({physicsStep:i,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r72-G03-clear-fade',c.guards[0].state==='completed');
  t('r72-G04-fade-planned-end',c.guardFadeItems[0].actualEndStep===c.guardFadeItems[0].plannedEndStep&&c.guardFadeItems[0].finalWeight===0);
  t('r72-G07-sequential-guards',c.setGuard({x:1,y:0},2,4).ok&&c.guards.length===2); }
{ const c=mk(); c.setGuard({x:-1,y:0},3,0); c.step({physicsStep:1,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r72-G06-register-early-ok',c.replaceGuard({x:0,y:-1},2,2).ok); }
{ const a=new MotionCPrime('rA','cfg1'),b=new MotionCPrime('rB','cfg1');
  t('r72-S07-config-run-isolation',a.fadeConfigRegistry[0].runId==='rA'&&b.fadeConfigRegistry[0].runId==='rB');
  const c=mk(); c.registerSource({sourceId:'a',type:'continuous',dir:{x:1,y:0},mag:3,ttlSteps:100,step:0});
  c.registerSource({sourceId:'b',type:'continuous',dir:{x:0,y:1},mag:3,ttlSteps:100,step:0});
  t('r72-S01-register',c.sources.length===2); t('r72-S02-refresh',c.refreshSource('a',100,0).ok);
  c.step({physicsStep:1,inputVec:{x:0,y:0},velReal:{x:0,y:0}}); c.cancelSource('a'); c.cancelSource('b');
  for(let i=2;i<=5;i++)c.step({physicsStep:i,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r72-S05-fade-end-planned',c.fadeItems.every(f=>f.actualEndStep===f.plannedEndStep));
  t('r72-S08-multi-fade-match',valid(bundleOf(c))&&c.fadeItems.length===2);
  const z=mk(); z.registerSource({sourceId:'z',type:'impulse',dir:{x:1,y:0},mag:0,ttlSteps:10,step:0});
  z.step({physicsStep:1,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r72-S06-zero-weight-valid',valid(bundleOf(z))); }
// 封存负例经真实入口
{ const mkSeal=()=>{const c=mk();c.step({physicsStep:1,inputVec:{x:0,y:0},velReal:{x:0,y:0}});return c;};
  let c=mkSeal(); c.tryExternalWrite('x');
  t('r72-F01-pending-to-incomplete',c.sealState==='fail-seal-incomplete'&&c.sealed);
  t('r72-F03-readback-unverified',c.sealEvidenceItems.every(x=>x.readbackVerified===false&&x.saved===false));
  t('r72-F15-incomplete-no-new-run',!c.canStartNewRun());
  t('r72-F18-no-overwrite',c.sealWithEvidence('other',null)==='fail-seal-incomplete'&&c.sealReason==='external-write:x');
  t('r72-F19-sealed-flag-not-success',c.sealed===true&&c.sealState!=='fail-sealed');
  t('r72-F20-no-reset-clear',c.canStartNewRun()===false&&c.sealEvidenceItems.length===6);
  const forged=(mut)=>{const cc=mkSeal();const ev={runId:'run1',configVersion:'cfg1',epochId:cc.epochId,physicsStep:1,target:{x:0,y:0},output:cc.ledger[0].output,writerId:'cprime-controller',sources:[],guards:[],ledgerComplete:true,lastEventSeq:0,failReason:'boom',evidenceItems:['log','ledgerSnapshot','parameterSnapshot','failRecord','runEpochEventRef','integrityRefs'].map(n=>({name:n,ref:'mem://run1/'+n,payload:{},checksum:'x',complete:true}))};mut(ev,cc);return cc.sealWithEvidence('boom',ev)==='fail-seal-incomplete'&&!cc.canStartNewRun();};
  t('r72-F-mem-ref-reject',forged(()=>{}));
  t('r72-F-forged-ledgerComplete',forged(ev=>{ev.ledgerComplete=true;}));
  t('r72-F06-no-writer',forged(ev=>{ev.writerId=null;}));
  t('r72-F07-no-source-evidence',forged(ev=>{ev.sources=null;}));
  t('r72-F08-no-guard-evidence',forged(ev=>{ev.guards=null;}));
  t('r72-F09-no-eventseq',forged(ev=>{ev.lastEventSeq=null;}));
  t('r72-F10-cfg-mismatch',forged(ev=>{ev.configVersion='other';}));
  t('r72-F11-save-fail-incomplete',forged(ev=>{ev.evidenceItems[0].ref=null;}));
  t('r72-F12-readback-fail-incomplete',forged(ev=>{ev.evidenceItems[1].ref='file:///nonexistent';}));
  t('r72-F13-checksum-wrong',forged(ev=>{ev.evidenceItems[2].checksum='fnv1a:00000000';}));
  t('r72-F14-snapshot-tamper',forged(ev=>{ev.evidenceItems[3].payload={failReason:'other'};}));
  t('r72-F16-no-auth',forged(()=>{}));
}

// ===== 报告73第四轮：fading覆盖/零淡出/结束步公式/结束事件字段 =====
const stepN=(c,a,b)=>{for(let i=a;i<=b;i++)c.step({physicsStep:i,inputVec:{x:0,y:0},velReal:{x:0,y:0}});};
{ const c=mk(); c.setGuard({x:-1,y:0},3,50); c.clearGuard(50);
  t('r73-planned-formula-54',c.guardFadeItems[0].plannedEndStep===54);
  stepN(c,51,54);
  t('r73-actual-end-54',c.guardFadeItems[0].actualEndStep===54&&c.guardFadeItems[0].finalWeight===0&&c.guards[0].state==='completed');
  const e=c.step({physicsStep:55,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r73-no-contrib-after-end',!e.contributions.some(x=>x.kind==='guard')&&valid(bundleOf(c))); }
{ const c=new MotionCPrime('run1','cfg1',{...DEFAULT_CONFIG,fadeSteps:1});
  c.setGuard({x:-1,y:0},3,10); c.clearGuard(10); stepN(c,11,12);
  t('r73-fadeR1-end12',c.guardFadeItems[0].plannedEndStep===12&&c.guardFadeItems[0].actualEndStep===12&&valid(bundleOf(c))); }
{ const c=mk(); c.setGuard({x:-1,y:0},3,0); stepN(c,1,1); c.clearGuard(1); stepN(c,2,2);
  t('r73-setguard-fading-reject',!c.setGuard({x:1,y:0},2,2).ok);
  const w=c.guards[0].weight;
  t('r73-fading-replace-ok',c.replaceGuard({x:0,y:-1},2,2).ok);
  const old=c.guards[0],neu=c.guards[1],oi=c.guardFadeItems.find(f=>f.ownerId===old.guardId);
  t('r73-fading-old-ended-real-item',old.state==='superseded'&&oi.actualEndStep===2&&Math.abs(oi.finalWeight-w)<1e-12&&oi.supersedesGuardId===neu.guardId);
  t('r73-fading-one-effective',c.guards.filter(g=>g.state==='fading').length===1);
  stepN(c,3,6);
  t('r73-fading-replace-valid',valid(bundleOf(c))&&neu.state==='completed');
  const mut=(n,f)=>{const v=bundleOf(c);f(v);t(n,!valid(v));};
  mut('r73-neg-endStep-missing',v=>{delete v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.endStep;});
  mut('r73-neg-endStep-early',v=>{v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.endStep-=1;});
  mut('r73-neg-endStep-late',v=>{v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.endStep+=1;});
  mut('r73-neg-finalWeight-missing',v=>{delete v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.finalWeight;});
  mut('r73-neg-finalWeight-tamper',v=>{v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.finalWeight=0.99;});
  mut('r73-neg-fadeEndSeq-wrong',v=>{v.b.guardFadeItems[0].fadeEndEventSeq=999;});
  mut('r73-neg-end-item-ghost',v=>{v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.guardFadeItemId='ghost';});
  mut('r73-neg-end-guard-wrong',v=>{v.b.guardEvents.find(e=>e.data?.endReason==='superseded').guardId=neu.guardId;});
  mut('r73-neg-end-run',v=>{v.b.guardEvents.find(e=>e.data?.endReason==='superseded').runId='other';});
  mut('r73-neg-end-epoch',v=>{v.b.guardEvents.find(e=>e.data?.endReason==='superseded').epochId='other';});
  mut('r73-neg-sample-after-end',v=>{v.b.guardWeightSamples.push({ownerId:old.guardId,kind:'guard',runId:'run1',configVersion:'cfg1',epochId:v.e[0].epochId,physicsStep:9,eventSeq:999,weight:0.1,sampleReason:'fade'});v.sum.guardWeightSamples++;});
  mut('r73-neg-superseded-no-new-link',v=>{delete v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.supersededBy;});
  mut('r73-neg-bidirectional-mismatch',v=>{v.b.guardFadeItems[0].supersedesFadeItemId='ghost';});
  mut('r73-neg-planned-formula',v=>{const it=v.b.guardFadeItems[0];it.plannedEndStep-=1;v.b.guardEvents.find(e=>e.data?.endReason==='superseded').data.plannedEndStep-=1;});
}
{ const c=new MotionCPrime('run1','cfg1',{...DEFAULT_CONFIG,fadeSteps:0});
  c.setGuard({x:-1,y:0},3,0); stepN(c,1,1);
  t('r73-zero-fade-replace-ok',c.replaceGuard({x:0,y:-1},2,1).ok);
  t('r73-zero-fade-no-ghost-events',!c.guardEvents.some(e=>e.type==='guard-fade-create'||e.type==='guard-fade-end')&&c.guardFadeItems.length===0);
  stepN(c,2,2);
  t('r73-zero-fade-valid',valid(bundleOf(c))&&c.guards.every(g=>g.state==='completed'));
  const mut=(n,f)=>{const v=bundleOf(c);f(v);t(n,!valid(v));};
  mut('r73-neg-zero-ghost-end',v=>{v.b.guardEvents.push({eventSeq:v.b.guardEvents.length+1,type:'guard-fade-end',guardId:v.b.guards[0].guardId,runId:'run1',configVersion:'cfg1',epochId:v.e[0].epochId,physicsStep:1,data:{guardFadeItemId:'ghost',endStep:1,plannedEndStep:1,endReason:'weight-zero',finalWeight:0}});v.sum.guardEvents++;});
  mut('r73-neg-zero-ghost-create',v=>{v.b.guardEvents.push({eventSeq:v.b.guardEvents.length+1,type:'guard-fade-create',guardId:v.b.guards[0].guardId,runId:'run1',configVersion:'cfg1',epochId:v.e[0].epochId,physicsStep:1,data:{guardFadeItemId:'ghost'}});v.sum.guardEvents++;});
}
{ const c=mk(); c.setGuard({x:-1,y:0},0,0); stepN(c,1,1); c.clearGuard(1); stepN(c,2,2);
  t('r73-zero-weight-no-fade',c.guardFadeItems.length===0&&!c.guardEvents.some(e=>e.type.startsWith('guard-fade'))&&valid(bundleOf(c))); }
{ const c=mk(); c.setGuard({x:-1,y:0},3,0); c.clearGuard(0); stepN(c,1,4);
  t('r73-ended-then-new-ok',c.setGuard({x:1,y:0},2,4).ok); }
{ const c=guardScenario(); const mut=(n,f)=>{const v=bundleOf(c);f(v);t(n,!valid(v));};
  mut('r73-neg-weightzero-end-early',v=>{const fe=v.b.guardEvents.find(e=>e.data?.endReason==='weight-zero');fe.physicsStep-=1;fe.data.endStep-=1;const it=v.b.guardFadeItems.find(f=>f.fadeItemId===fe.data.guardFadeItemId);it.actualEndStep-=1;it.fadeEndStep-=1;});
  mut('r73-neg-weightzero-final-nonzero',v=>{const fe=v.b.guardEvents.find(e=>e.data?.endReason==='weight-zero');fe.data.finalWeight=0.5;v.b.guardFadeItems.find(f=>f.fadeItemId===fe.data.guardFadeItemId).finalWeight=0.5;});
  mut('r73-neg-expected-count-mismatch',v=>{v.b.guardEvents.find(e=>e.type==='guard-clear').data.fadeCreateExpected=0;});
}

// ===== 报告74第五轮：Guard淡出权重曲线 =====
{ const c=mk(); c.setGuard({x:-1,y:0},3,50); c.clearGuard(50);
  const w={}; for(let i=51;i<=54;i++){c.step({physicsStep:i,inputVec:{x:0,y:0},velReal:{x:0,y:0}});w[i]=c.guardWeightSamples.filter(x=>x.sampleReason==='fade').pop().weight;}
  t('r74-curve-51-54',w[51]===0.75&&w[52]===0.5&&w[53]===0.25&&w[54]===0);
  t('r74-no-early-zero',w[51]>0&&w[52]>0&&w[53]>0&&c.guardFadeItems[0].actualEndStep===54);
  const e=c.step({physicsStep:55,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r74-curve-valid',valid(bundleOf(c))&&!e.contributions.some(x=>x.kind==='guard'));
  const mut=(n,f)=>{const v=bundleOf(c);f(v);t(n,!valid(v));};
  mut('r74-neg-early-zero-53',v=>{v.b.guardWeightSamples.find(x=>x.sampleReason==='fade'&&x.physicsStep===53).weight=0;});
  mut('r74-neg-curve-wrong-52',v=>{v.b.guardWeightSamples.find(x=>x.sampleReason==='fade'&&x.physicsStep===52).weight=0.4;});
  mut('r74-neg-contrib-curve-wrong',v=>{v.b.guardWeightSamples.find(x=>x.sampleReason==='contribution'&&x.physicsStep===51).weight=1;});
  mut('r74-neg-config-version-wrong',v=>{v.b.guardEvents.find(x=>x.type==='guard-clear').data.fadeConfigVersion=9;});
  mut('r74-neg-fadeR-tamper',v=>{v.b.guardEvents.find(x=>x.type==='guard-clear').data.fadeR=2;});
  mut('r74-neg-planned-and-actual-shift',v=>{const it=v.b.guardFadeItems[0];it.plannedEndStep=53;it.actualEndStep=53;it.fadeEndStep=53;const fe=v.b.guardEvents.find(x=>x.type==='guard-fade-end');fe.physicsStep=53;fe.data.endStep=53;fe.data.plannedEndStep=53;});
  mut('r74-neg-end-early',v=>{const fe=v.b.guardEvents.find(x=>x.type==='guard-fade-end');fe.physicsStep=53;fe.data.endStep=53;});
  mut('r74-neg-end-late',v=>{const fe=v.b.guardEvents.find(x=>x.type==='guard-fade-end');fe.physicsStep=55;fe.data.endStep=55;});
  mut('r74-neg-zero-but-item-exists',v=>{v.b.guardWeightSamples.find(x=>x.sampleReason==='fade'&&x.physicsStep===52).weight=0;});
  mut('r74-neg-item-removed-no-end',v=>{v.b.guardEvents=v.b.guardEvents.filter(x=>x.type!=='guard-fade-end');v.sum.guardEvents=v.b.guardEvents.length;});
  mut('r74-neg-sample-gap',v=>{v.b.guardWeightSamples=v.b.guardWeightSamples.filter(x=>!(x.sampleReason==='fade'&&x.physicsStep===52));v.sum.guardWeightSamples=v.b.guardWeightSamples.length;});
  mut('r74-neg-after-end-sample',v=>{v.b.guardWeightSamples.push({ownerId:c.guards[0].guardId,kind:'guard',runId:'run1',configVersion:'cfg1',epochId:v.e[0].epochId,physicsStep:55,eventSeq:999,weight:0.1,sampleReason:'fade'});v.sum.guardWeightSamples++;});
}
{ const c=new MotionCPrime('run1','cfg1',{...DEFAULT_CONFIG,fadeSteps:1});
  c.setGuard({x:-1,y:0},3,10); c.clearGuard(10);
  c.step({physicsStep:11,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r74-fadeR1-step11-positive',c.guards[0].weight===0.5&&c.guards[0].state==='fading');
  c.step({physicsStep:12,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r74-fadeR1-end12-zero',c.guards[0].weight===0&&c.guardFadeItems[0].actualEndStep===12&&valid(bundleOf(c))); }
{ const c=mk(); c.setGuard({x:-1,y:0},3,50); c.clearGuard(50);
  c.cfg.fadeSteps=9; // 全局配置中途变化，旧Guard仍用绑定fadeR=3
  c.fadeConfigRegistry.push({runId:'run1',configVersion:1,fadeR:9,effectiveFromStep:51,eventSeq:0});
  stepN(c,51,54);
  t('r74-bound-config-not-global',c.guardFadeItems[0].actualEndStep===54&&valid(bundleOf(c))); }

// ===== 报告75第六轮：淡出中途覆盖终止采样对应覆盖步 =====
DEFAULT_CONFIG.fadeSteps=3; // r74绑定配置测试改了共享cfg，恢复基线
const coverScenario=()=>{const c=mk();c.setGuard({x:-1,y:0},3,50);c.clearGuard(50);
  c.step({physicsStep:51,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  c.replaceGuard({x:0,y:-1},2,52); stepN(c,53,56); return c;};
{ const c=coverScenario(); const old=c.guards[0],oi=c.guardFadeItems.find(f=>f.ownerId===old.guardId);
  const es=c.guardWeightSamples.filter(x=>x.ownerId===old.guardId&&x.sampleReason==='fade-end');
  t('r75-cover52-end-sample-0.5',es.length===1&&es[0].physicsStep===52&&es[0].weight===0.5);
  t('r75-cover52-item-event-consistent',oi.actualEndStep===52&&oi.finalWeight===0.5&&old.state==='superseded'
    &&c.guardEvents.find(e=>e.guardId===old.guardId&&e.type==='guard-fade-end').data.finalWeight===0.5);
  t('r75-cover-valid',valid(bundleOf(c)));
  const e=c.step({physicsStep:57,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r75-no-contrib-after-cover',!e.contributions.some(x=>x.sourceId===old.guardId)&&valid(bundleOf(c)));
  const mut=(n,f)=>{const v=bundleOf(c);f(v);t(n,!valid(v));};
  const endS=v=>v.b.guardWeightSamples.find(x=>x.ownerId===old.guardId&&x.sampleReason==='fade-end');
  mut('r75-neg-prev-step-weight-0.75',v=>{endS(v).weight=0.75;});
  mut('r75-neg-end-weight-wrong',v=>{endS(v).weight=0.4;});
  mut('r75-neg-triple-tamper-same-wrong',v=>{endS(v).weight=0.75;
    v.b.guardEvents.find(e=>e.guardId===old.guardId&&e.type==='guard-fade-end').data.finalWeight=0.75;
    v.b.guardFadeItems.find(f=>f.ownerId===old.guardId).finalWeight=0.75;});
  mut('r75-neg-cover-step-tamper',v=>{endS(v).physicsStep=51;});
  mut('r75-neg-fadeR-tamper',v=>{v.b.guardEvents.find(e=>e.guardId===old.guardId&&e.type==='guard-clear').data.fadeR=2;});
  mut('r75-neg-planned-tamper',v=>{v.b.guardFadeItems.find(f=>f.ownerId===old.guardId).plannedEndStep=55;});
  mut('r75-neg-end-sample-deleted',v=>{v.b.guardWeightSamples=v.b.guardWeightSamples.filter(x=>x!==endS(v));v.sum.guardWeightSamples=v.b.guardWeightSamples.length;});
  mut('r75-neg-end-sample-duplicated',v=>{v.b.guardWeightSamples.push({...endS(v)});v.sum.guardWeightSamples++;});
  mut('r75-neg-sample-after-cover',v=>{v.b.guardWeightSamples.push({ownerId:old.guardId,kind:'guard',runId:'run1',configVersion:'cfg1',epochId:v.e[0].epochId,physicsStep:53,eventSeq:999,weight:0.25,sampleReason:'fade'});v.sum.guardWeightSamples++;});
  mut('r75-neg-contrib-after-cover',v=>{v.e.push({...v.e[v.e.length-1],seq:v.e.length+1,physicsStep:99,contributions:[{sourceId:old.guardId,vec:{x:0,y:0},status:'superseded',kind:'guard'}]});v.sum.entries++;v.sum.contributions++;});
  mut('r75-neg-end-sample-run',v=>{endS(v).runId='other';});
  mut('r75-neg-end-sample-cfg',v=>{endS(v).configVersion='other';});
  mut('r75-neg-end-sample-epoch',v=>{endS(v).epochId='other';});
  mut('r75-neg-end-sample-seq-order',v=>{endS(v).eventSeq=9999;});
}
{ // 同步重合：52步先step采样fade=.5，再replaceGuard(52)，fade-end唯一且=.5
  const c=mk(); c.setGuard({x:-1,y:0},3,50); c.clearGuard(50); stepN(c,51,52);
  t('r75-same-step-cover-ok',c.replaceGuard({x:0,y:-1},2,52).ok);
  const old=c.guards[0];
  const fs=c.guardWeightSamples.filter(x=>x.ownerId===old.guardId&&x.physicsStep===52);
  t('r75-same-step-unique-end',fs.filter(x=>x.sampleReason==='fade-end').length===1
    &&fs.every(x=>x.weight===0.5)&&fs.find(x=>x.sampleReason==='fade').eventSeq<fs.find(x=>x.sampleReason==='fade-end').eventSeq);
  stepN(c,53,56); t('r75-same-step-valid',valid(bundleOf(c))); }
{ // 配置中途变化仍按绑定fadeR；覆盖步=planned步终止0；逾期/逆序拒绝
  const c=new MotionCPrime('run1','cfg1',{...DEFAULT_CONFIG,fadeSteps:3}); c.setGuard({x:-1,y:0},3,50); c.clearGuard(50);
  c.cfg.fadeSteps=9; c.fadeConfigRegistry.push({runId:'run1',configVersion:1,fadeR:9,effectiveFromStep:51,eventSeq:0});
  c.step({physicsStep:51,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
  t('r75-bound-config-cover',c.replaceGuard({x:0,y:-1},2,52).ok
    &&c.guardFadeItems[0].finalWeight===0.5);
  stepN(c,53,62); t('r75-bound-config-valid',valid(bundleOf(c))); }
{ const c=mk(); c.setGuard({x:-1,y:0},3,50); c.clearGuard(50); stepN(c,51,53);
  t('r75-cover-at-planned',c.replaceGuard({x:0,y:-1},2,54).ok&&c.guardFadeItems[0].finalWeight===0);
  stepN(c,55,58); t('r75-cover-at-planned-valid',valid(bundleOf(c))); }
{ const c=mk(); c.setGuard({x:-1,y:0},3,50); c.clearGuard(50);
  t('r75-overdue-cover-reject',!c.replaceGuard({x:0,y:-1},2,55).ok&&c.guards[0].state==='fading');
  t('r75-backward-cover-reject',!c.replaceGuard({x:0,y:-1},2,49).ok&&c.guards[0].state==='fading'); }
{ // wbc≠1：权重0.5的Guard淡出中途覆盖（mag非零weight=1，构造wbc经clear前采样改不了，
  // 用fadeR=1、clear10、11步覆盖：终止=.5且无ghost）
  const c=new MotionCPrime('run1','cfg1',{...DEFAULT_CONFIG,fadeSteps:1});
  c.setGuard({x:-1,y:0},3,10); c.clearGuard(10);
  t('r75-fadeR1-cover11',c.replaceGuard({x:0,y:-1},2,11).ok&&c.guardFadeItems[0].finalWeight===0.5);
  stepN(c,12,14); t('r75-fadeR1-cover-valid',valid(bundleOf(c))
    &&!c.guardWeightSamples.some(x=>x.ownerId===c.guards[0].guardId&&x.physicsStep>=12)); }


// ===== 报告76第七轮：Guard采样记录↔事件载荷逐字段一致性 =====
{ const c=coverScenario(); const old=c.guards[0];
  t('r76-baseline-valid',valid(bundleOf(c)));
  const mut=(n,f)=>{const v=bundleOf(c);f(v);t(n,!valid(v));};
  const endS=v=>v.b.guardWeightSamples.find(x=>x.ownerId===old.guardId&&x.sampleReason==='fade-end');
  const endE=v=>v.b.guardEvents.find(e=>e.eventSeq===endS(v).eventSeq);
  const fadeS=v=>v.b.guardWeightSamples.find(x=>x.ownerId===old.guardId&&x.sampleReason==='fade');
  const fadeE=v=>v.b.guardEvents.find(e=>e.eventSeq===fadeS(v).eventSeq);
  const conS=v=>v.b.guardWeightSamples.find(x=>x.ownerId===old.guardId&&x.sampleReason==='contribution');
  const conE=v=>v.b.guardEvents.find(e=>e.eventSeq===conS(v).eventSeq);
  mut('r76-neg-fade-end-event-weight',v=>{endE(v).data.weight=0.75;});
  mut('r76-neg-fade-end-event-reason',v=>{endE(v).data.sampleReason='fade';});
  mut('r76-neg-fade-event-weight',v=>{fadeE(v).data.weight=0.9;});
  mut('r76-neg-fade-event-reason',v=>{fadeE(v).data.sampleReason='activate';});
  mut('r76-neg-contribution-event-weight',v=>{conE(v).data.weight=0.1;});
  mut('r76-neg-contribution-event-vec',v=>{conE(v).data.vec={x:9,y:9};});
  mut('r76-neg-event-deleted',v=>{v.b.guardEvents=v.b.guardEvents.filter(e=>e!==endE(v));v.sum.guardEvents=v.b.guardEvents.length;});
  mut('r76-neg-event-duplicated',v=>{v.b.guardEvents.push({...endE(v)});v.sum.guardEvents++;});
  mut('r76-neg-event-guardId',v=>{endE(v).guardId=c.guards[1].guardId;});
  mut('r76-neg-event-runId',v=>{endE(v).runId='other';});
  mut('r76-neg-event-configVersion',v=>{endE(v).configVersion='other';});
  mut('r76-neg-event-epochId',v=>{endE(v).epochId='other';});
  mut('r76-neg-event-physicsStep',v=>{endE(v).physicsStep=51;});
  mut('r76-neg-event-eventSeq',v=>{endE(v).eventSeq=9999;});
  mut('r76-neg-double-tamper-equal-wrong',v=>{endS(v).weight=0.75;endE(v).data.weight=0.75;});
  mut('r76-neg-sample-kind',v=>{endS(v).kind='source';});
  mut('r76-neg-orphan-sample-event',v=>{const e={...fadeE(v)};v.b.guardEvents.splice(v.b.guardEvents.indexOf(fadeE(v))+1,0,e);
    v.b.guardEvents.forEach((x,i)=>{x.eventSeq=i+1;});
    v.b.guardWeightSamples.forEach(x=>{const m=v.b.guardEvents.find(y=>y.guardId===x.ownerId&&(y.type==='guard-weight-sample'||y.type==='guard-sample')&&y.physicsStep===x.physicsStep&&Math.abs((y.data?.weight??NaN)-x.weight)<1e-12);});
    v.sum.guardEvents=v.b.guardEvents.length;});
}

console.log(`test-cprime: ${pass} pass, ${fail} fail` + (fails.length ? ' FAILS=' + fails.join(',') : ''));
process.exit(fail ? 1 : 0);
