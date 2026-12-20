import fs from 'node:fs'; import assert from 'node:assert';
const root=new URL('../YLJ-CPRIME-E3/assets/scripts/',import.meta.url);
let pg=fs.readFileSync(new URL('cprime/PlatformGate.ts',root),'utf8');
// minimal type-strip (pure module)
pg=pg.replace(/export interface PlatStep \{[^}]*\}/,'')
 .replace('contactPlat: boolean,','contactPlat,')
 .replace('contactNormal: number[] | null, platVel: { x: number; z: number }): {','contactNormal, platVel) {')
 .replace(/supportedReal: boolean; supportVel: \{ x: number; z: number \}; reason: string \} \{/,'')
 .replace('(steps: PlatStep[]): {','(steps) {')
 .replace(/validPlatform: boolean; reasons: string\[\]; platTravel: number;/,'')
 .replace(/charTravel: number; slip: number; contactSteps: number;/,'')
 .replace(/lastContactStep: number \| null; endOverlap: boolean \} \{/,'')
 .replace('const reasons: string[] = []','const reasons = []')
 .replace(/export interface ContactNormalResult \{[^}]*\}/s,'')
 .replace('function readVec(fn: unknown, self: unknown): number[] | null {','function readVec(fn, self) {')
 .replace('export function extractContactNormal(event: unknown,','export function extractContactNormal(event,')
 .replace('selfName: string, otherName: string): ContactNormalResult {','selfName, otherName) {')
 .replace('const base: ContactNormalResult =','const base =')
 .replace('const e: any = event as any;','const e = event;')
 .replace('(fn as (o: unknown) => void).call(self, out)','fn.call(self, out)');
fs.writeFileSync(new URL('./PlatformGate.mjs',import.meta.url),pg);
const {supportDecision,extractContactNormal}=await import('./PlatformGate.mjs');
let n=0; const ok=(c,m)=>{assert(c,m);n++;console.log('ok',n,m);};
const ev=(contacts,self='FixtureChar',other='Platform')=>({selfCollider:{node:{name:self}},otherCollider:{node:{name:other}},contacts});
const contact=(onA,onB,isBodyA=true)=>({isBodyA,
  getWorldNormalOnA(out){Object.assign(out,{x:onA[0],y:onA[1],z:onA[2]});},
  getWorldNormalOnB(out){Object.assign(out,{x:onB[0],y:onB[1],z:onB[2]});},
  getWorldPointOnA(out){Object.assign(out,{x:0,y:0.4,z:0});}});
// 1 normal read
let r=extractContactNormal(ev([contact([0,1,0],[0,-1,0])]),'FixtureChar','Platform');
ok(r.normal&&r.normal[1]===1&&r.rawOnB[1]===-1&&r.isBodyA===true,'1 valid normal via getWorldNormalOnA');
// 2 no contacts field
r=extractContactNormal(ev(undefined),'FixtureChar','Platform');
ok(!r.normal&&r.reason==='contacts-not-array','2 no contacts: reject');
// 3 empty
r=extractContactNormal(ev([]),'FixtureChar','Platform');
ok(!r.normal&&r.reason==='contacts-empty','3 empty contacts: reject');
// 4 no reader
r=extractContactNormal(ev([{isBodyA:true}]),'FixtureChar','Platform');
ok(!r.normal&&r.reason==='normal-unreadable','4 contact without reader: reject');
// 5 invalid result
r=extractContactNormal(ev([contact([0,NaN,0],[0,0,0])]),'FixtureChar','Platform');
ok(!r.normal,'5 invalid normal value: reject');
r=extractContactNormal(ev([contact([0,0,0],[0,0,0])]),'FixtureChar','Platform');
ok(!r.normal,'5b zero normal: reject');
// 6 opposite direction by identity: isBodyA=false, OnA already converted by engine impl
r=extractContactNormal(ev([contact([0,1,0],[0,1,0],false)]),'FixtureChar','Platform');
ok(r.normal[1]===1&&r.isBodyA===false,'6 isBodyA=false: OnA used as platform->char, raw recorded');
// 7 non-platform
r=extractContactNormal(ev([contact([0,1,0],[0,-1,0])],'FixtureChar','Ground'),'FixtureChar','Platform');
ok(!r.normal&&r.reason==='not-platform-contact','7 non-platform contact cannot impersonate');
// 8 inject when up
let d=supportDecision(true,[0,1,0],{x:1,z:0});
ok(d.supportedReal&&d.supportVel.x===1,'8 real up contact: inject');
// 9 release zero + no-normal zero
d=supportDecision(false,null,{x:1,z:0}); ok(d.supportVel.x===0,'9 released: zero');
d=supportDecision(true,null,{x:1,z:0}); ok(!d.supportedReal&&d.supportVel.x===0,'9b contact without normal: zero');
// static: main uses extractor, diag2, queue B r1, no .normal prop read
const main=fs.readFileSync(new URL('cprime/CPrimeE3Main.ts',root),'utf8');
ok(main.includes('extractContactNormal')&&!main.includes('contacts?.[0]?.normal'),'main uses real API, old .normal gone');
ok(main.includes('E3-m7-diag2.txt')&&main.includes('CONTACT-STRUCT-DIAG'),'diag2 + struct diag');
ok(main.includes("j.arch === 'B' && j.repeat === 1"),'queue B r1 only');
console.log(`test93 PASS ${n}/${n}`);
