// E3 static/unit tests (Node): robot verdict logic, topHit evidence
// derivation, E2-copy diff discipline, single-writer grep, Bullet config.
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { E3_CASES, evaluateAutoDone, deriveTopHitCtx, median, evaluateE3Env } from '../project/assets/scripts/RobotCore.ts';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const repo=join(root,'..','..');
const rd=p=>readFileSync(join(root,p),'utf8');
let pass=0,fail=0;
const t=(n,fn)=>{let c=false,x='';try{c=!!fn();}catch(e){x=String(e?.message??e);}
  c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${x}`);};
t('cases 15 unique',()=>E3_CASES.length===15&&new Set(E3_CASES).size===15);
t('autoDone all pass',()=>evaluateAutoDone(E3_CASES.map(id=>({id,status:'PASS',detail:''}))).verdict==='PASS');
t('autoDone missing not pass',()=>{const r=evaluateAutoDone(E3_CASES.slice(0,14).map(id=>({id,status:'PASS',detail:''})));
  return r.verdict==='FAIL'&&r.missing.length===1;});
t('autoDone one fail not pass',()=>evaluateAutoDone(E3_CASES.map((id,i)=>({id,status:i?'PASS':'FAIL',detail:''}))).verdict==='FAIL');
t('autoDone blocked counted',()=>evaluateAutoDone(E3_CASES.map(id=>({id,status:'BLOCKED',detail:''}))).blocked===15);
const ctx=(o)=>deriveTopHitCtx({mode:'move',move:{x:1,y:0},displacementSpeed:3,
  otherName:'EastBlock',sheepPos:{x:3,z:3},otherPos:{x:4.5,z:3},...o}).ctx;
t('derive valid east',()=>{const c=ctx({});return c.source==='move'&&c.moving&&c.validDirection;});
t('derive ground invalid',()=>ctx({otherName:'Ground',otherPos:{x:3,z:3}}).validDirection===false);
t('derive burst source',()=>ctx({mode:'burst'}).source==='burst');
t('derive stationary not moving',()=>ctx({displacementSpeed:0.1}).moving===false);
t('derive away invalid',()=>ctx({move:{x:-1,y:0}}).validDirection===false);
t('median',()=>median([3,1,2])===2);
// E2 copies: only import-extension (+MotionSystem injection) diffs
for(const f of readdirSync(join(root,'project/assets/scripts/e2')).filter(f=>f.endsWith('.ts'))){
  t('e2copy '+f,()=>{
    const orig=readFileSync(join(repo,'reports/S3-NEXT-MOTION-ISOLATION-002/src',f),'utf8');
    let copy=rd('project/assets/scripts/e2/'+f);
    copy=copy.replace(/from '(\.\/[A-Za-z]+)'/g,"from '$1.ts'");
    if(f==='MotionSystem.ts'){
      copy=copy.replace("constructor(opts:{viewport:{w:number;h:number};layout?:Layout;layoutText?:string;physics?:any}){\n    if(opts.physics)this.physics=opts.physics; // E3 adaptation: injected BulletPhysicsPort",
        "constructor(opts:{viewport:{w:number;h:number};layout?:Layout;layoutText?:string}){");
      copy=copy.replace("// Facade wiring Input -> ActionManager -> Motion -> PhysicsPort.\n// E3 copy: physics port injectable (BulletPhysicsPort); logic otherwise E2-identical.",
        "// Facade wiring Input -> ActionManager -> Motion -> PhysicsPort(Bullet E2 stand-in).");
    }
    if(f==='ActionManager.ts')copy=copy.replace('qi:number=PARAMS.qiInitial; q12=0; // E3 adaptation: qi widened from literal type for Creator tsc','qi=PARAMS.qiInitial; q12=0;');
    return copy===orig;
  });
}
const scene=rd('project/assets/scripts/MotionE3Isolation.ts');
const port=rd('project/assets/scripts/BulletPhysicsPort.ts');
t('robot inputs via InputCore path',()=>scene.includes('system.touchStart')&&scene.includes('system.touchMove'));
t('no direct physicsRoot position writes in scene',()=>
  !/physicsRoot\.set(World)?Position/.test(scene.replace("this.physicsRoot.setPosition(HOME.x,HOME.y,HOME.z)","")));
t('port sole setWorldPosition in hardReset',()=>
  (port.match(/setWorldPosition/g)||[]).length===1&&port.includes('syncSceneToPhysics'));
t('port write guard Motion',()=>port.includes("source!=='Motion'")&&port.includes('violations'));
t('no hand-filled topHit ctx in scene',()=>
  !scene.includes('validDirection:true')&&scene.includes('deriveTopHitCtx'));
t('all cases in robot',()=>E3_CASES.every(id=>scene.includes(`beginCase('${id}')`)));
t('standby no autorun',()=>scene.includes('STANDBY')&&!scene.includes('startRobot();\n    this.log(\'STANDBY'));
const engine=JSON.parse(rd('project/settings/v2/packages/engine.json'));
const mods=engine.modules.configs.defaultConfig;
t('bullet ammo config',()=>mods.cache.physics._option==='physics-ammo'
  &&mods.cache['physics-ammo']._value===true&&mods.cache['physics-builtin']._value===false
  &&mods.cache['physics-cannon']._value===false);
const glb=createHash('sha256').update(readFileSync(join(root,'project/assets/resources/sheep/fluffy-sheep-v2.glb'))).digest('hex');
t('glb sha unchanged',()=>glb==='96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d');
const pkg=JSON.parse(rd('project/package.json'));
t('creator 3.8.6',()=>pkg.creator.version==='3.8.6');

// FIX-001 E3-01 env gate negative tests (injected env, no Creator tampering)
const env=(o)=>evaluateE3Env({creatorVersion:'3.8.6',physicsWorldName:'BulletWorld',bulletConstantPresent:true,...o});
t('FIX-ENV-01 3.8.6+Bullet PASS',()=>env({}).pass===true);
t('FIX-ENV-02 3.8.5 FAIL',()=>env({creatorVersion:'3.8.5'}).pass===false&&env({creatorVersion:'3.8.5'}).versionCheck===false);
t('FIX-ENV-03 3.8.0 FAIL',()=>env({creatorVersion:'3.8.0'}).pass===false);
t('FIX-ENV-04 3.9.0 FAIL',()=>env({creatorVersion:'3.9.0'}).pass===false);
t('FIX-ENV-05 non-Bullet backend FAIL',()=>env({physicsWorldName:'CannonWorld'}).pass===false&&env({physicsWorldName:'PhysXWorld'}).pass===false&&env({physicsWorldName:'BuiltinWorld'}).pass===false);
t('FIX-ENV-06 backend missing FAIL',()=>env({physicsWorldName:undefined}).pass===false&&env({physicsWorldName:null}).pass===false&&env({physicsWorldName:''}).pass===false);
t('FIX-ENV-07 version missing FAIL',()=>env({creatorVersion:undefined}).pass===false&&env({creatorVersion:null}).pass===false&&env({creatorVersion:''}).pass===false);
t('FIX-ENV-08 bullet constant present but not enabled FAIL',()=>env({physicsWorldName:'BuiltinWorld',bulletConstantPresent:true}).pass===false);
t('FIX-ENV-09 version 3.8.60 FAIL suffix ok',()=>env({creatorVersion:'3.8.60'}).pass===false&&env({creatorVersion:'3.8.6-community'}).pass===true);
t('FIX-ENV-10 scene blocks 02-15 on env fail',()=>scene.includes("status:'BLOCKED',detail:'E3-01 env gate FAIL")&&scene.includes('evaluateE3Env'));
t('FIX-ENV-11 no loose env checks remain',()=>!scene.includes("startsWith('3.8')")&&!scene.includes('builtin|cannon'));

console.log(`TOTAL pass=${pass} fail=${fail}`);
process.exit(fail?1:0);
