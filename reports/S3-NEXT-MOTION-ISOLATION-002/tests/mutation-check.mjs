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
  ['M07 delete overlap validation', 'src/LayoutCore.ts', "if(Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r) return {ok:false,reason:'overlap-'+ids[i]+'-'+ids[j]};", ''],
  ['M08 delete checkpoint restore qi', 'src/MotionSystem.ts', 'this.am.qi=c.qi;', ''],
  ['M09 delete same-contact guard', 'src/ActionManager.ts', "if(this.activeContacts.has(contactId))return this.reject('topHit','same-contact');", ''],
  ['M10 delete recover guard', 'src/ActionManager.ts', "if(this.mode==='recover')return this.reject('burst','recover');", ''],
];
let pass = 0, fail = 0;
for (const [name, file, from, to] of muts) {
  const path = join(root, file); const orig = readFileSync(path, 'utf8');
  const hash0 = createHash('sha256').update(orig).digest('hex');
  if (!orig.includes(from)) { console.log(`FAIL ${name} pattern-missing`); fail++; continue; }
  writeFileSync(path, orig.replace(from, to));
  let detected = false;
  try { execFileSync('node', [join(root, 'tests/test-motion.mjs')], { stdio: 'pipe' }); }
  catch { detected = true; }
  writeFileSync(path, orig);
  const hash1 = createHash('sha256').update(readFileSync(path, 'utf8')).digest('hex');
  const ok = detected && hash0 === hash1;
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} detected=${detected} restoreHashMatch=${hash0 === hash1}`);
}
console.log(`TOTAL pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
