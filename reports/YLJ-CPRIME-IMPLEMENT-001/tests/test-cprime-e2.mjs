// C′单独E2隔离接入自动化（YLJ-CPRIME-E2-001）Node纯逻辑，非Creator/Bullet。
import { createFixtureBranch, validateRunRecords, FIXTURE_DT } from '../src/FixtureCPrimeAdapter.ts';
let pass=0,fail=0;const fails=[];
const t=(n,c)=>{c?pass++:(fail++,fails.push(n));console.log(`${c?'PASS':'FAIL'} ${n}`);};
const mk=()=>createFixtureBranch('CPrime','e2run','cfg1');
const run=(a,steps,input,vel={x:0,y:0,z:0})=>{let v={...vel};const rs=[];
  for(let i=1;i<=steps;i++){const r=a.step({physicsStep:i,input:typeof input==='function'?input(i):input,velReal:v});rs.push(r);v=r.velAfter;}return rs;};
// M1 基础移动 E2
{const a=mk();const rs=run(a,120,{x:1,y:0});
 t('e2-m1-reach-target',Math.abs(rs.at(-1).velAfter.x-4)<0.05&&Math.abs(rs.at(-1).velAfter.z)<1e-9);
 t('e2-m1-vy-passthrough',rs.every(r=>r.velAfter.y===0));
 t('e2-m1-records-valid',a.validateRun().complete);}
{const a=mk();const rs=run(a,180,i=>i<=60?{x:1,y:0}:{x:0,y:0});
 const stopX=rs.at(-1).posAfter.x-rs[59].posAfter.x;
 t('e2-m1-stop-converge',Math.abs(rs.at(-1).velAfter.x)<0.05&&stopX>0&&stopX<2);}
{const a=mk();const rs=run(a,120,i=>i<=60?{x:1,y:0}:{x:-1,y:0});
 t('e2-m1-reverse',rs.at(-1).velAfter.x<-3.9);}
{const a=mk();const rs=run(a,120,{x:1,y:1});
 t('e2-m1-diagonal',Math.abs(Math.hypot(rs.at(-1).velAfter.x,rs.at(-1).velAfter.z)-4)<0.05);}
{const a=mk();const rs=run(a,120,{x:0.5,y:0});
 t('e2-m1-analog',Math.abs(rs.at(-1).velAfter.x-2)<0.05);}
// M4 外部冲量源（量纲：持续externalNet合成，非瞬时dv冒充）
{const a=mk();a.controller.registerSource({sourceId:'imp',type:'impulse',dir:{x:0,y:1},mag:3,ttlSteps:30,step:0});
 const rs=run(a,90,{x:1,y:0});
 t('e2-m4-external-present',rs[0].externalNet.y===3);
 t('e2-m4-recover',Math.abs(rs.at(-1).velAfter.z)<0.2&&a.validateRun().complete);}
// M5 Burst门控逻辑
{const a=mk();t('e2-m5-air-reject',!a.controller.requestIntent('Burst',{grounded:false,cooldownReady:true}).ok);
 t('e2-m5-ground-ok',a.controller.requestIntent('Burst',{grounded:true,cooldownReady:true}).ok);
 const rs=run(a,30,{x:1,y:0});t('e2-m5-burst-target',rs[0].target.x===9);}
// M6a Brace逻辑门控（阻挡位移闭环需E3，不在此冒充）
{const a=mk();t('e2-m6a-brace-ok',a.controller.requestIntent('Brace').ok);
 const rs=run(a,60,{x:1,y:0});t('e2-m6a-brace-target',rs[0].target.x===1.5&&a.validateRun().complete);}
// M7a 持续源cap合成（平台承载需E3）
{const a=mk();for(const id of['a','b'])a.controller.registerSource({sourceId:id,type:'continuous',group:'g',dir:{x:0,y:1},mag:6,ttlSteps:100,step:0});
 const rs=run(a,10,{x:0,y:0});t('e2-m7a-group-cap',Math.abs(rs[0].externalNet.y-9)<1e-9);}
// Guard经适配器淡出闭合
{const a=mk();a.controller.setGuard({x:-1,y:0},3,0);a.controller.clearGuard(0);
 const rs=run(a,10,{x:0,y:0});
 t('e2-guard-fade-terminal',a.controller.guards[0].state==='completed'&&a.validateRun().complete);
 t('e2-guard-recorded',rs.some(r=>r.guardStates.length===1));}
// 负例
{let e=false;try{createFixtureBranch('A','r','c');}catch{e=true;}t('e2-neg-wrong-branch',e);}
{let e=false;try{createFixtureBranch('B','r','c');}catch{e=true;}t('e2-neg-b-branch',e);}
{const a=mk();let e=false;try{a.step({physicsStep:1,input:{x:0,y:0},velReal:{x:0,y:0,z:0},dt:1/30});}catch{e=true;}t('e2-neg-dt',e);}
{const a=mk();let e=false;try{a.step({physicsStep:1,input:{x:0,y:0},velReal:{x:NaN,y:0,z:0}});}catch{e=true;}t('e2-neg-nan-vel',e);}
{const a=mk();a.step({physicsStep:1,input:{x:0,y:0},velReal:{x:0,y:0,z:0}});
 let e1=false,e2=false,e3=false;
 try{a.step({physicsStep:1,input:{x:0,y:0},velReal:{x:0,y:0,z:0}});}catch{e1=true;}
 try{a.step({physicsStep:0,input:{x:0,y:0},velReal:{x:0,y:0,z:0}});}catch{e2=true;}
 try{a.step({physicsStep:3,input:{x:0,y:0},velReal:{x:0,y:0,z:0}});}catch{e3=true;}
 t('e2-neg-dup-reverse-skip-step',e1&&e2&&e3);}
{const a=mk();run(a,5,{x:1,y:0});const recs=structuredClone(a.records);recs[2].output.x+=1;
 t('e2-neg-record-tamper',!validateRunRecords(recs,a.controller).complete);}
{const a=mk();run(a,5,{x:1,y:0});const recs=structuredClone(a.records);recs[1].writerId='A-continuous';
 t('e2-neg-writer-ab-mix',!validateRunRecords(recs,a.controller).complete);}
{const a=mk();run(a,5,{x:1,y:0});const recs=structuredClone(a.records);recs.splice(2,1);
 t('e2-neg-record-missing',!validateRunRecords(recs,a.controller).complete);}
{const a=mk();run(a,5,{x:1,y:0});a.controller.ledger[2].output={x:99,y:0};
 t('e2-neg-ledger-tamper',!a.validateRun().complete);}
{const a=mk();run(a,3,{x:1,y:0});a.controller.step({physicsStep:99,inputVec:{x:0,y:0},velReal:{x:0,y:0}});
 t('e2-neg-bypass-adapter-detected',!a.validateRun().complete);}
{const a=mk();run(a,3,{x:1,y:0});a.controller.sealWithEvidence('forced',null);
 let e=false;try{a.step({physicsStep:4,input:{x:0,y:0},velReal:{x:0,y:0,z:0}});}catch{e=true;}
 t('e2-neg-sealed-step-reject',e&&a.controller.sealState==='fail-seal-incomplete'&&!a.controller.canStartNewRun());}
t('e2-dt-fixed',FIXTURE_DT===1/60);

// 报告78 记录完整性：逐字段篡改（只改公开记录一字段，shadow独立预期不变）
const tamper=(name,mut,setup)=>{const a=mk();if(setup)setup(a);run(a,10,{x:1,y:0});
  const before=a.validateRun().complete;mut(a.records[4],a);
  const v=a.validateRun();t(name,before&&!v.complete&&v.reasons.length>0);};
tamper('e2fix-neg-input-tamper',r=>{r.input.x+=0.5;});
tamper('e2fix-neg-velReal-tamper',r=>{r.velReal.z+=0.5;});
tamper('e2fix-neg-intent-tamper',r=>{r.intent='Burst';});
tamper('e2fix-neg-externalNet-tamper',r=>{r.externalNet.y+=1;},
  a=>a.controller.registerSource({sourceId:'imp',type:'impulse',dir:{x:0,y:1},mag:3,ttlSteps:5,step:0}));
tamper('e2fix-neg-guardStates-tamper',r=>{r.guardStates[0].weight=0.123;},
  a=>{a.controller.setGuard({x:-1,y:0},3,0);a.controller.clearGuard(0);});
tamper('e2fix-neg-posAfter-tamper',r=>{r.posAfter.x+=0.5;});
// 结构异常
{const a=mk();run(a,10,{x:1,y:0});a.records.splice(4,1);
 t('e2fix-neg-record-deleted',!a.validateRun().complete);}
{const a=mk();run(a,10,{x:1,y:0});a.records.splice(4,0,structuredClone(a.records[4]));
 t('e2fix-neg-record-duplicated',!a.validateRun().complete);}
{const a=mk();run(a,10,{x:1,y:0});[a.records[3],a.records[4]]=[a.records[4],a.records[3]];
 t('e2fix-neg-record-swapped',!a.validateRun().complete);}
tamper('e2fix-neg-physicsStep-tamper',r=>{r.physicsStep+=10;});
tamper('e2fix-neg-runId-tamper',r=>{r.runId='other-run';});
tamper('e2fix-neg-configVersion-tamper',r=>{r.configVersion='cfgX';});
tamper('e2fix-neg-epochId-tamper',r=>{r.epochId='other:epoch1';});
{const a=mk();run(a,10,{x:1,y:0});a.controller.ledger.splice(4,1);
 t('e2fix-neg-ledger-entry-deleted',!a.validateRun().complete);}
{const a=mk();run(a,5,{x:1,y:0});
 t('e2fix-neg-shadow-missing-direct-call',!validateRunRecords(structuredClone(a.records),a.controller).complete);}
{const a=mk();a.controller.setGuard({x:-1,y:0},3,0);a.controller.clearGuard(0);run(a,10,{x:0,y:0});
 t('e2fix-guard-run-still-valid',a.validateRun().complete);}

console.log(`\nCPrimeE2: ${pass} PASS, ${fail} FAIL${fails.length?' fails='+fails.join(','):''}`);
process.exit(fail?1:0);
