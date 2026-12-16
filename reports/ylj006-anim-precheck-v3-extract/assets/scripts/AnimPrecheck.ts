// TEST-ONLY Stage B animation precheck V2. Not a formal controller.
// V2 fix (authorized 2026-12-16): check instance ROOT node itself first,
// then children. V1 only used getComponentInChildren and missed the
// SkeletalAnimation mounted on the Prefab root (fluffy-sheep-runtime).
// Plays idle (loop) then landing (once), returns to idle.
// Never touches physics root/rigidbody/collider/camera.
import { Node, SkeletalAnimation, AnimationClip } from 'cc';
const NAMES=['idle','charge','sprint','landing','respawn_sheepish','intro'];
function nodePath(n:Node|null):string{
  if(!n) return 'null';
  const parts:string[]=[]; let cur:Node|null=n;
  while(cur){parts.unshift(cur.name); cur=cur.parent;}
  return parts.join('>');
}
export function runAnimPrecheck(inst: Node){
  const rootAnim=inst.getComponent(SkeletalAnimation);
  const childAnim=rootAnim?null:inst.getComponentInChildren(SkeletalAnimation);
  const anim=rootAnim||childAnim;
  const where=rootAnim?'root-self':(childAnim?'children':'not-found');
  console.log(`[ANIM-PRECHECK] BEGIN instNode=${inst.name} rootSelf=${!!rootAnim} childrenChecked=${!rootAnim} found=${!!anim} foundAt=${where}`);
  if(!anim){console.log('[ANIM-PRECHECK] FAIL reason=no-SkeletalAnimation-root-and-children STOP');return;}
  console.log(`[ANIM-PRECHECK] COMPONENT node=${anim.node?anim.node.name:'null'} path=${nodePath(anim.node)} enabled=${(anim as any).enabled} playOnLoad=${(anim as any).playOnLoad}`);
  const clips=(anim as any).clips||[];
  console.log(`[ANIM-PRECHECK] CLIPS count=${clips.length} names=${clips.map((c:any)=>c?c.name:'null').join(',')}`);
  const def=(anim as any).defaultClip;
  console.log(`[ANIM-PRECHECK] DEFAULT-CLIP name=${def?def.name:'null'}`);
  const states:any={};
  for(const n of NAMES){ try{states[n]=anim.getState(n);}catch(e){states[n]=null;}
    console.log(`[ANIM-PRECHECK] STATE name=${n} exists=${!!states[n]} duration=${states[n]?states[n].duration:'-'}`); }
  if(!states.idle||!states.landing){console.log('[ANIM-PRECHECK] FAIL reason=idle-or-landing-state-missing STOP');return;}
  states.idle.wrapMode=AnimationClip.WrapMode.Loop;
  states.landing.wrapMode=AnimationClip.WrapMode.Normal;
  anim.play('idle');
  console.log('[ANIM-PRECHECK] PLAY idle loop=true expect=breathing-alive-sheep');
  setTimeout(()=>{ console.log(`[ANIM-PRECHECK] IDLE-CHECK isPlaying=${states.idle.isPlaying} time=${states.idle.time}`);
    anim.play('landing');
    console.log('[ANIM-PRECHECK] PLAY landing once=true expect=landing-squash-then-stop');
    let landingTimeout: ReturnType<typeof setTimeout>;
    const iv=setInterval(()=>{ if(!states.landing.isPlaying){clearInterval(iv);clearTimeout(landingTimeout);
      anim.play('idle');
      console.log('[ANIM-PRECHECK] LANDING-DONE returned=idle');
      setTimeout(()=>console.log(`[ANIM-PRECHECK] RESULT idlePlaying=${states.idle.isPlaying} landingPlaying=${states.landing.isPlaying} candidate=PASS-pending-human-visual`),1500);
    }},200);
    landingTimeout=setTimeout(()=>{clearInterval(iv);console.log('[ANIM-PRECHECK] LANDING-TIMEOUT check-manually');},15000);
  },5000);
}
