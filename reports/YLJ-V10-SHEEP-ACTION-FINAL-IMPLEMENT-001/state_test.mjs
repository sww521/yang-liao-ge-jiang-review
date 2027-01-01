// 状态切换与复位测试：真实执行生产脚本 SheepV4Bootstrap（Cocos 最小桩 + Node 类型剥离）
// 用法: node state_test.mjs <SheepV4Bootstrap.ts>
// 变换处理：仅移除 import 块与 @ccclass 装饰器并注入 cc 桩，生产方法体原文执行，不重写动作公式。
import { readFileSync, writeFileSync, mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { pathToFileURL } from 'url';

const srcPath = process.argv[2];
if (!srcPath) { console.log('FAIL 未提供生产源码路径'); process.exit(1); }
let src = readFileSync(srcPath, 'utf8');
const origLen = src.length;
src = src.replace(/import \{[\s\S]*?\} from 'cc';/, '');
src = src.replace(/const \{ ccclass \} = _decorator;/, '');
src = src.replace(/@ccclass\([^)]*\)\s*/, '');
const stub = `
class Node {
  constructor(name=''){ this.name=name; this.children=[]; this.scale={x:1,y:1,z:1};
    this.position={x:0,y:0,z:0}; this.rotation={x:0,y:0,z:0}; this.calls=[]; }
  setScale(x,y,z){ this.scale={x,y,z}; this.calls.push(['setScale',x,y,z]); }
  setPosition(x,y,z){ this.position={x,y,z}; this.calls.push(['setPosition',x,y,z]); }
  setRotationFromEuler(x,y,z){ this.rotation={x,y,z}; this.calls.push(['setRotationFromEuler',x,y,z]); }
  addChild(n){ this.children.push(n); }
  getComponent(){ return null; } getComponentsInChildren(){ return []; }
  getComponentInChildren(){ return null; } addComponent(){ return {}; }
}
class Component { constructor(){ this.node=new Node('root'); } }
class Prefab {} class AnimationClip {} class SkeletalAnimation {} class Animation {}
class MeshRenderer {} class SkinnedMeshRenderer {} class Material {}
class Color { constructor(...a){} }
class EventKeyboard {}
const _decorator={}; const resources={load(){}}; const instantiate=(p)=>new Node('sheep');
const primitives={}; const utils={}; const input={on(){}}; const Input={EventType:{KEY_DOWN:1,KEY_UP:2}};
const KeyCode={SPACE:32,DIGIT_0:48,DIGIT_1:49,DIGIT_2:50,DIGIT_3:51};
`;
const dir = mkdtempSync(join(tmpdir(), 'sheep-state-'));
const modPath = join(dir, 'production.mts');
writeFileSync(modPath, stub + src);
console.log(`production_source=${srcPath} chars=${origLen} transform=strip-import+decorator,inject-cc-stub`);
const mod = await import(pathToFileURL(modPath).href);
const Cls = mod.SheepV4Bootstrap;
if (!Cls) { console.log('FAIL 生产类 SheepV4Bootstrap 未导出'); process.exit(1); }

let fails = 0;
const ok = (name, cond, detail='') => { console.log(`${cond?'PASS':'FAIL'} ${name}${detail?' | '+detail:''}`); if(!cond) fails++; };
const near = (a,b,e=1e-9)=>Math.abs(a-b)<=e;
function fresh() {
  const c = new Cls();
  c.sheepNode = new (Object.getPrototypeOf(c.node).constructor)('sheep');
  c.pivotNode = new (Object.getPrototypeOf(c.node).constructor)('pivot');
  c.sheepNode.setPosition(0,-0.53,0);
  return c;
}
const baseline = (c) => near(c.sheepNode.scale.x,1)&&near(c.sheepNode.scale.y,1)&&near(c.sheepNode.scale.z,1)
  && near(c.pivotNode.position.x,0)&&near(c.pivotNode.position.y,0.53)&&near(c.pivotNode.position.z,0)
  && near(c.pivotNode.rotation.x,0)&&near(c.pivotNode.rotation.y,-12)&&near(c.pivotNode.rotation.z,0);
const snap = (c)=>JSON.stringify({s:c.sheepNode.scale,p:c.pivotNode.position,r:c.pivotNode.rotation,mode:c.actMode});

// 1 fly 结束调用复位：中途污染变换，跑到结束必须精确回基准
{
  const c=fresh(); c.actMode='fly'; c.actT=0.5; c.codeAnim(0.01);
  const mid={...c.pivotNode.rotation};
  c.actT=1.14; c.codeAnim(0.02);
  ok('fly结束复位基准(缩放1/轴心0.53/旋转0,-12,0)', baseline(c), `midRotX=${mid.x.toFixed(1)} end=${snap(c)}`);
  ok('fly结束回breath且actT清零', c.actMode==='breath'&&near(c.actT,0), snap(c));
}
// 2 onDisable 清理状态并复位
{
  const c=fresh(); c.charging=true; c.charge=0.8; c.actMode='fly'; c.actT=0.7;
  c.sheepNode.setScale(1.12,0.72,1.12); c.pivotNode.setPosition(0,1.5,0); c.pivotNode.setRotationFromEuler(-180,-12,0);
  c.onDisable();
  ok('onDisable清理charging/charge/actMode/actT', c.charging===false&&near(c.charge,0)&&c.actMode==='breath'&&near(c.actT,0), snap(c));
  ok('onDisable复位变换无残值', baseline(c), snap(c));
}
// 3 压扁中途切 fly（经生产 onKey），结束恢复
{
  const c=fresh(); c.onKey({keyCode:50}); // DIGIT_2 squash
  for(let i=0;i<18;i++) c.codeAnim(0.05); // 0.9s 压扁中途
  const squashed=c.sheepNode.scale.y;
  c.onKey({keyCode:51}); // DIGIT_3 fly
  for(let i=0;i<40 && c.actMode==='fly';i++) c.codeAnim(0.05);
  ok('压扁中途切fly结束恢复基准', baseline(c) && c.actMode==='breath', `squashY=${squashed.toFixed(3)} end=${snap(c)}`);
}
// 4 charging 切 squash/breath/fly 各分支绝对赋值不继承残值
{
  const c=fresh(); c.charging=true; c.charge=0;
  for(let i=0;i<20;i++) c.codeAnim(0.05);
  const charged=c.sheepNode.scale.y;
  c.charging=false; c.onKey({keyCode:50}); c.codeAnim(0.001); // squash 起点
  const sq={...c.sheepNode.scale};
  c.sheepNode.setScale(9,9,9); c.pivotNode.setPosition(9,9,9); c.pivotNode.setRotationFromEuler(9,9,9);
  c.onKey({keyCode:49}); c.codeAnim(0.001); // breath 覆盖污染值
  const brOk = c.sheepNode.scale.y<1.05 && Math.abs(c.pivotNode.position.y-0.53)<0.02 && Math.abs(c.pivotNode.rotation.x)<1;
  c.sheepNode.setScale(9,9,9); c.pivotNode.setPosition(9,9,9);
  c.onKey({keyCode:51}); c.codeAnim(0.001); // fly 覆盖污染值
  const flyOk = c.sheepNode.scale.y<1.1 && Math.abs(c.pivotNode.position.y-0.53)<0.05;
  ok('charging蓄力压扁由生产逻辑执行', charged<=0.905, `chargeScaleY=${charged.toFixed(3)}`);
  ok('模式切换绝对赋值不继承残值(squash/breath/fly)', sq.y>0.95 && brOk && flyOk, `squashStartY=${sq.y.toFixed(3)} breathOk=${brOk} flyOk=${flyOk}`);
}
// 5 连续触发 fly 5 次无累积
{
  const c=fresh(); let allBase=true; const ends=[];
  for(let k=0;k<5;k++){
    c.onKey({keyCode:51});
    for(let i=0;i<40 && c.actMode==='fly';i++) c.codeAnim(0.05);
    ends.push(snap(c)); if(!baseline(c)) allBase=false;
  }
  ok('连续触发5次无缩放/旋转/位置累积', allBase, ends[4]);
}
// 6 squash 重复帧缩放有界（累积写法会越界）
{
  const c=fresh(); c.onKey({keyCode:50}); let maxXZ=0,minY=9;
  for(let i=0;i<64;i++){ c.codeAnim(0.025); maxXZ=Math.max(maxXZ,c.sheepNode.scale.x); minY=Math.min(minY,c.sheepNode.scale.y); }
  ok('squash形变模式缩放保持1(形变权重驱动)', maxXZ===1 && minY===1, `maxXZ=${maxXZ.toFixed(4)} minY=${minY.toFixed(4)}`);
}

// 7 四分支完整变换覆盖：污染 9,8,7 后经生产入口触发，逐分量按生产公式核预期
function pollute(c){ c.sheepNode.setScale(9,8,7); c.pivotNode.setPosition(9,8,7); c.pivotNode.setRotationFromEuler(9,8,7); }
function nine(branch,c,exp){
  const got=[c.sheepNode.scale.x,c.sheepNode.scale.y,c.sheepNode.scale.z,
    c.pivotNode.position.x,c.pivotNode.position.y,c.pivotNode.position.z,
    c.pivotNode.rotation.x,c.pivotNode.rotation.y,c.pivotNode.rotation.z];
  const names=['scale.x','scale.y','scale.z','position.x','position.y','position.z','rotation.x','rotation.y','rotation.z'];
  names.forEach((n,i)=>ok(`${branch}.${n}`, near(got[i],exp[i],1e-6), `got=${got[i]} exp=${exp[i]}`));
}
{ // charging: charge 0.5 + dt0.001*1.2
  const c=fresh(); pollute(c); c.charging=true; c.charge=0.5; c.codeAnim(0.001);
  const ch=0.5+0.001*1.2, sx=1+0.04*ch, sy=1-0.10*ch;
  const a=-(8*ch)*Math.PI/180, vy=-0.53, vz=0.35;
  const ry=vy*Math.cos(a)-vz*Math.sin(a), rz=vy*Math.sin(a)+vz*Math.cos(a);
  nine('charging',c,[sx,sy,sx,0,-ry,0.35-rz,-(8*ch),-12,0]);
  ok('charging.state', c.charging===true && near(c.charge,ch,1e-9), `charge=${c.charge}`);
}
{ // squash: t=0.96 ph=0.6 c=1 峰值
  const c=fresh(); pollute(c); c.onKey({keyCode:50});
  ok('squash.actT清零', near(c.actT,0)&&c.actMode==='squash', snap(c));
  c.actT=0.799; c.codeAnim(0.001);
  nine('squash',c,[1,1,1,0,0.53,0,0,-12,0]);
}
{ // breath: t=1.0 呼吸公式
  const c=fresh(); pollute(c); c.onKey({keyCode:49});
  ok('breath.actT清零', near(c.actT,0)&&c.actMode==='breath', snap(c));
  c.actT=0.999; c.codeAnim(0.001);
  const b=Math.sin(Math.PI*2/3);
  nine('breath',c,[1-0.004*b,1+0.012*b,1-0.004*b,0,0.53,0,0,-12,0]);
}
{ // fly: t=0.575 ph=0.5
  const c=fresh(); pollute(c); c.onKey({keyCode:51});
  ok('fly.actT清零', near(c.actT,0)&&c.actMode==='fly', snap(c));
  c.actT=0.574; c.codeAnim(0.001);
  const st=1+0.08*Math.cos((0.5-0.18)/0.82*Math.PI*0.5), sx=1/Math.sqrt(st);
  nine('fly',c,[sx,st,sx,0,0.53+1.05,0,-180,-12,0]);
}

console.log(fails===0 ? 'STATE TEST ALL PASS' : `STATE TEST ${fails} FAIL`);
process.exit(fails===0?0:1);
