import fs from 'node:fs'; import assert from 'node:assert';
const root=new URL('../YLJ-CPRIME-E3/assets/scripts/',import.meta.url);
let pg=fs.readFileSync(new URL('cprime/PlatformGate.ts',root),'utf8');
// minimal type-strip for this pure module (interfaces/annotations only)
pg=pg.replace(/export interface PlatStep \{[^}]*\}/,'')
 .replace('contactPlat: boolean,','contactPlat,')
 .replace('contactNormal: number[] | null, platVel: { x: number; z: number }): {','contactNormal, platVel) {')
 .replace(/supportedReal: boolean; supportVel: \{ x: number; z: number \}; reason: string \} \{/,'')
 .replace('(steps: PlatStep[]): {','(steps) {')
 .replace(/validPlatform: boolean; reasons: string\[\]; platTravel: number;/,'')
 .replace(/charTravel: number; slip: number; contactSteps: number;/,'')
 .replace(/lastContactStep: number \| null; endOverlap: boolean \} \{/,'')
 .replace('const reasons: string[] = []','const reasons = []');
fs.writeFileSync(new URL('./PlatformGate.mjs',import.meta.url),pg);
const {evaluatePlatform,supportDecision}=await import('./PlatformGate.mjs');
let n=0; const ok=(c,m)=>{assert(c,m);n++;console.log('ok',n,m);};
// supportDecision cases (task E2 3,4,5,6,7,10: same gate B/C')
let d=supportDecision(false,[0,1,0],{x:1,z:0}); ok(!d.supportedReal&&d.supportVel.x===0,'geom-only/no-contact: no inject');
d=supportDecision(true,null,{x:1,z:0}); ok(!d.supportedReal&&d.supportVel.x===0,'contact without normal: no inject');
d=supportDecision(true,[0,-1,0],{x:1,z:0}); ok(!d.supportedReal&&d.supportVel.x===0,'normal not up: no inject');
d=supportDecision(true,[0,1,0],{x:1,z:0}); ok(d.supportedReal&&d.supportVel.x===1,'real contact normal up: inject platVel');
d=supportDecision(false,null,{x:1,z:0}); ok(d.supportVel.x===0,'contact released: supportVel zero');
// gate: report88 pattern (plat moves, char 0.36, no real contact) rejected, contactSteps=0
const mk=(contact,charEnd)=>Array.from({length:360},(_,s)=>({step:s,platX:s/60,charX:charEnd*Math.min(s,133)/133,contact:contact&&s>=10,overlap:s<134}));
let g=evaluatePlatform(mk(false,0.36)); ok(!g.validPlatform&&g.contactSteps===0&&g.lastContactStep===null,'report88 pattern rejected, contactSteps real-only=0');
g=evaluatePlatform(Array.from({length:360},(_,s)=>({step:s,platX:s/60,charX:s/60,contact:s>=10,overlap:true})));
ok(g.validPlatform&&g.contactSteps===350&&g.lastContactStep===359,'true carrying positive, contactSteps/last consistent');
// static source assertions
const main=fs.readFileSync(new URL('cprime/CPrimeE3Main.ts',root),'utf8');
const td=fs.readFileSync(new URL('fixture/TestDefinitions.ts',root),'utf8');
ok(main.includes("stepNode.active = j.cell !== 'M7-platform'"),'M7 disables StepBlock');
ok(main.includes('stepBlockActive')&&main.includes('colliderInventory'),'readback+inventory logged');
ok(!main.includes('contactPlat || supported')&&!main.includes('supported ?'),'no geom-supported contact/inject path');
ok(main.includes('geomSupportedCandidate')&&main.includes('supportedReal')&&main.includes('supportVelReason'),'fields split');
ok(main.includes("j.arch === 'B' && j.repeat === 1"),'diag queue = B r1 only');
ok(/id: 'T8'[\s\S]*?stepBlock: true/.test(td),'T8 stepBlock retained');
ok(!/id: 'T7'[\s\S]*?stepBlock: true[\s\S]*?id: 'T8'/.test(td),'T7 has no stepBlock');
// regression: sha module untouched presence + gate travel criterion unchanged
ok(fs.readFileSync(new URL('cprime/Sha256.ts',root),'utf8').includes('sha256'),'sha module present (report86 regression surface)');
console.log(`test90 PASS ${n}/${n}`);
