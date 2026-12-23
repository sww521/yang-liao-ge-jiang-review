// Mutations must make E2 fail; restore byte-identical after each.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const core='project/assets/scripts/FoundationCore.ts';
const iso='project/assets/scripts/FoundationIsolation.ts';
const route='project/assets/scripts/FoundationRoute.ts';
const input='project/assets/scripts/FoundationInput.ts';
const group='project/assets/scripts/FoundationGroup.ts';
const orig=readFileSync(core,'utf8'); const origIso=readFileSync(iso,'utf8'); const origRoute=readFileSync(route,'utf8'); const origInput=readFileSync(input,'utf8'); const origGroup=readFileSync(group,'utf8');
const hash=s=>createHash('sha256').update(s).digest('hex');
const muts=[
 ['input-sign-flip', s=>s.replace('camForward.x / nf * iy','-camForward.x / nf * iy')],
 ['ownership-allow-all', s=>s.replace('if (cur === undefined || cur === writer)','if (true)')],
 ['interface-accept', s=>s.replace('accepted: false','accepted: true')],
 ['facing-sign-flip', s=>s.replace('Math.atan2(dir.x, dir.z)','Math.atan2(-dir.x, dir.z)')],
 ['contact-exit-noop', s=>s.replace('const n = (this.counts.get(k) ?? 0) - 1;','const n = (this.counts.get(k) ?? 0);')],
 ['auto-start-ignore-failure', s=>s.replace('const proceed = ok === true;','const proceed = true;')],
 ['drift-invalid-as-zero', s=>s.replace('const valid = samples.length >= 2','const valid = true || samples.length >= 2')],
 ['velocity-property-regression', s=>s.replace('rb.getLinearVelocity(v)','v.copy((rb as any).linearVelocity)'), iso],
 ['anim-root-lookup-removed', s=>s.replace('inst.getComponent(SkeletalAnimation)','inst.getComponentInChildren(SkeletalAnimation)'), iso],
 ['route-bypass-cube-east', s=>s.replace('const CUBE_ROUTE_SOUTH_X = 2.6;','const CUBE_ROUTE_SOUTH_X = 4.6;'), iso],
 ['cube-history-replaced-by-current', s=>s.replace("checks['cubeContact'] = this.cubeContactSeen","checks['cubeContact'] = this.contacts.has('PhysicsRoot','DynamicCube')"), iso],
 ['route-dynamic-direction-reversed', s=>s.replace('y: -dz / dist','y: dz / dist'), route],
 ['applied-input-log-one-frame-ahead', s=>s.replace('this.appliedInput = sanitize(applied);','this.appliedInput = sanitize(this.nextInput);'), input],
 ['group-mask-wrong-expected', s=>s.replace('mask: 5','mask: 1'), group],
 ['group-mask-readback-invalid-accepted', s=>s.replace('!!v && Number.isFinite(v.group)','true || !!v && Number.isFinite(v.group)'), group],
 ['reset-vel-ignored', s=>s.replace("mag(s.cubeAng) >= T.angVelRadS","mag(s.cubeAng) >= 999")],
];
let ok=0;
for(const [name,fn,file] of muts){
  const target=file||core, src=file===iso?origIso:(file===route?origRoute:(file===input?origInput:(file===group?origGroup:orig)));
  const mutated=fn(src);
  writeFileSync(target,mutated);
  let failed=false;
  try{ execFileSync('node',['tests/test-foundation.mjs'],{stdio:'pipe'}); }catch(e){ failed=true; }
  writeFileSync(target,src);
  console.log(`${failed?'PASS':'FAIL'} mutation ${name} caught=${failed} changed=${mutated!==src} beforeSha256=${hash(src)} mutatedSha256=${hash(mutated)} restoredSha256=${hash(readFileSync(target,'utf8'))}`);
  if(failed) ok++;
}
console.log(`restoreHashMatch=${hash(readFileSync(core,'utf8'))===hash(orig)&&hash(readFileSync(iso,'utf8'))===hash(origIso)&&hash(readFileSync(route,'utf8'))===hash(origRoute)&&hash(readFileSync(input,'utf8'))===hash(origInput)&&hash(readFileSync(group,'utf8'))===hash(origGroup)} mutations=${ok}/${muts.length}`);
process.exit(ok===muts.length?0:1);
