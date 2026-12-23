// Mutation: delete key guards, E2 must fail. Restores files, verifies hash.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const muts = [
  ['M01 delete airborne burst guard', 'src/ActionManager.ts', "if(this.mode==='air')return this.reject('burst','airborne');", ''],
  ['M02 delete brace jump guard', 'src/ActionManager.ts', "if(this.brace)return this.reject('jump','brace-active-release-first');", ''],
  ['M03 delete touch occupancy guard', 'src/InputCore.ts', "if(this.owners.has(c)) return {ok:false,reason:'occupied-'+c};", ''],
  ['M04 delete focus clear', 'src/MotionSystem.ts', 'onFocusLost(_reason:string){this.input.clearAll();this.am.clearTransient();}', 'onFocusLost(_reason:string){}'],
  ['M05 delete cooldown guard', 'src/ActionManager.ts', "if(now-this.lastBurstAt<PARAMS.cooldownMs)return this.reject('burst','cooldown-650ms');", ''],
  ['M06 delete qi cap', 'src/ActionManager.ts', 'this.qi=Math.min(PARAMS.qiMax,this.qi+PARAMS.topHitGain);', 'this.qi=this.qi+PARAMS.topHitGain;'],
  ['M07 delete overlap validation', 'src/LayoutCore.ts', "if(d<hitRadiusPx(a.r,viewport)+hitRadiusPx(b.r,viewport)-1e-6) return {ok:false,reason:'overlap-'+ids[i]+'-'+ids[j]};", ''],
  ['M08 delete checkpoint restore ledger', 'src/MotionSystem.ts', 'this.am.restoreLedger(prepared.ledger);', ''],
  ['M11 FIX01 delete safeStop move seal', 'src/ActionManager.ts', "if(this.mode==='safeStop'||this.mode==='reset'){this.move={x:0,y:0};return;}", ''],
  ['M12 FIX02 delete layout sync on save', 'src/MotionSystem.ts', 'saveLayout(){ const saved=this.layoutEditor.save(); this.syncLayout(); return saved; }', 'saveLayout(){ return this.layoutEditor.save(); }'],
  ['M13 FIX03 bypass Motion reset writer', 'src/MotionSystem.ts', "this.motion.executeReset(this.physics,{position:targetPosition});", "this.physics.hardReset(targetPosition,'MotionSystem');"],
  ['M14 FIX04 drop burst cooldown from snapshot', 'src/ActionManager.ts', 'burstCooldownUntil:this.lastBurstAt+PARAMS.cooldownMs,', ''],
  ['M15 FIX05 delete invalid-source guard (burst guard now redundant with move-mode+source checks)', 'src/ActionManager.ts', "if(ctx.source!=='move')return this.reject('topHit','invalid-source');", ''],
  ['M16 FIX06 delete sustained burst command', 'src/MotionCore.ts', "if(am.mode==='burst')", "if(false)"],
  ['M17 FIX07 cancel clears all touches', 'src/InputCore.ts', 'this.touchControl.delete(id); this.owners.delete(c);\n    if(c===\'joystick\') this.vector={x:0,y:0};\n    return {ok:true,control:c,cancelled:true};', 'this.clearAll(); return {ok:true,control:c,cancelled:true};'],
  ['M18 FIX08 geometry coefficient mismatch', 'src/LayoutCore.ts', 'export const hitRadiusPx=(r:number,viewport:{w:number;h:number})=>r*viewport.h*1.6;', 'export const hitRadiusPx=(r:number,viewport:{w:number;h:number})=>r*viewport.h*1.0;'],
  ['M09 delete same-contact guard', 'src/ActionManager.ts', "if(this.activeContacts.has(contactId))return this.reject('topHit','same-contact');", ''],
  ['M19 FIX05 delete move-mode guard', 'src/ActionManager.ts', "if(this.mode!=='move')return this.reject('topHit','not-move-'+this.mode);", ''],
  ['M20 FIX05 restore default-pass ctx', 'src/ActionManager.ts', 'topHit(contactId:string,now:number,ctx:any){', "topHit(contactId:string,now:number,ctx:any={moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}}){"],
  ['M21 FIX04 delete snapshot validation gate', 'src/MotionSystem.ts', "if(invalid){this.input.clearAll();this.am.brace=false;this.am.move={x:0,y:0};this.am.pendingImpulse=null;this.am.endReset(false);return{ok:false,reason:'checkpoint-snapshot-invalid:'+invalid,sequence:seq};}", ''],
  ['M22 FIX04 delete position validation', 'src/MotionSystem.ts', "if(!isPlain(p)||!isFin(p.x)||!isFin(p.y)||!isFin(p.z)||Math.abs(p.x)>50||p.y<-10||p.y>50||Math.abs(p.z)>50)return 'snapshot-position';", ''],
  ['M23 FIX003 delete contactId guard', 'src/ActionManager.ts', "if(typeof contactId!=='string'||contactId.trim().length===0)return this.reject('topHit','invalid-contact-id');", ''],
  ['M24 FIX003 delete timestamp guard', 'src/ActionManager.ts', "if(typeof now!=='number'||!Number.isFinite(now)||now<0)return this.reject('topHit','invalid-timestamp');", ''],
  ['M25 FIX003 delete moveVector guard', 'src/ActionManager.ts', "return this.reject('topHit','invalid-move-vector');", "return {ok:true};"],
  ['M26 FIX003 delete burstResource cross check', 'src/MotionSystem.ts', "if(c.burstResource!==c.qi)return 'snapshot-cross-burstResource-qi';", ''],
  ['M27 FIX003 delete burst cooldown cross check', 'src/MotionSystem.ts', "if(c.burstCooldownUntil!==c.lastBurstAt+650)return 'snapshot-cross-burstCooldown';", ''],
  ['M28 FIX003 delete topHit cooldown cross check', 'src/MotionSystem.ts', "if(c.topHitCooldownUntil!==c.lastTopHitAt+650)return 'snapshot-cross-topHitCooldown';", ''],
  ['M29 FIX003 delete lastTopHit cross check', 'src/MotionSystem.ts', "else if(c.lastTopHit.at!==c.lastTopHitAt||c.lastTopHit.contactId.trim().length===0||c.lastTopHit.at<0)", "else if(false)"],
  ['M30 FIX003 delete uniqueness cross check', 'src/MotionSystem.ts', "if(!uniq(c.activeContacts))return 'snapshot-cross-activeContacts';", ''],
  ['M31 FIX004 rethrow clone exception bypass safeStop', 'src/MotionSystem.ts', "}catch(e:any){\n        seq.push('validateSnapshot');", "}catch(e:any){throw e;\n        seq.push('validateSnapshot');"],
  ['M32 FIX004 exception opens input instead of safeStop', 'src/MotionSystem.ts', "this.am.endReset(false);\n        return{ok:false,reason:'checkpoint-snapshot-exception'", "this.am.endReset(true);\n        return{ok:false,reason:'checkpoint-snapshot-exception'"],
  ['M33 FIX005 restore dynamic exception formatting rethrow', 'src/MotionSystem.ts', "reason:'checkpoint-snapshot-exception',sequence:seq", "reason:'checkpoint-snapshot-exception:'+String(e?.message??e),sequence:seq"],
  ['M10 delete recover guard', 'src/ActionManager.ts', "if(this.mode==='recover')return this.reject('burst','recover');", ''],
];
let pass = 0, fail = 0;
for (const [name, file, from, to] of muts) {
  const path = join(root, file); const orig = readFileSync(path, 'utf8');
  const hash0 = createHash('sha256').update(orig).digest('hex');
  if (!orig.includes(from)) { console.log(`FAIL ${name} pattern-missing`); fail++; continue; }
  writeFileSync(path, orig.replace(from, to));
  let detected = false;
  try { execFileSync('node', [join(root, 'tests/test-motion.mjs')], { stdio: 'pipe' }); execFileSync('node', [join(root, 'tests/test-fix001.mjs')], { stdio: 'pipe' }); execFileSync('node', [join(root, 'tests/test-fix002.mjs')], { stdio: 'pipe' }); execFileSync('node', [join(root, 'tests/test-fix003.mjs')], { stdio: 'pipe' }); execFileSync('node', [join(root, 'tests/test-fix004.mjs')], { stdio: 'pipe' }); }
  catch { detected = true; }
  writeFileSync(path, orig);
  const hash1 = createHash('sha256').update(readFileSync(path, 'utf8')).digest('hex');
  const ok = detected && hash0 === hash1;
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} detected=${detected} restoreHashMatch=${hash0 === hash1}`);
}
console.log(`TOTAL pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
