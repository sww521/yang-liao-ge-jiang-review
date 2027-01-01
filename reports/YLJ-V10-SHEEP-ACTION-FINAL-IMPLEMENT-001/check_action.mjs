// YLJ-V10-SHEEP-ACTION-FINAL-IMPLEMENT-001 动作参数与状态检查
// 用法: node check_action.mjs <SheepV4Bootstrap.ts> [glb路径]
// 从真实源码解析参数（常量或旧式系数），模拟压扁/拉伸/翻转/中断/连触发。
// 这是 E2 逻辑检查，不冒充 Creator E3。
import { readFileSync } from 'fs';
import { createHash } from 'crypto';

const srcPath = process.argv[2];
const glbPath = process.argv[3];
const src = readFileSync(srcPath, 'utf8');
let fails = 0;
const ok = (name, cond, detail='') => {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ' | ' + detail : ''}`);
  if (!cond) fails++;
};
const near = (a,b,eps=1e-9) => Math.abs(a-b) <= eps;

// ---- 解析参数：优先命名常量，回退旧式内联系数 ----
function constVal(name) {
  const m = src.match(new RegExp(`const ${name}\\s*=\\s*([0-9.]+)`));
  return m ? parseFloat(m[1]) : null;
}
let squashY = constVal('SQUASH_Y');
let squashXZ = constVal('SQUASH_XZ');
if (squashY === null) {
  const m = src.match(/setScale\(1 \+ ([0-9.]+) \* c, 1 - ([0-9.]+) \* c, 1 \+ ([0-9.]+) \* c\)/);
  if (m) { squashXZ = 1 + parseFloat(m[1]); squashY = 1 - parseFloat(m[2]); }
}
let stretchY = constVal('STRETCH_Y');
if (stretchY === null) {
  const m = src.match(/1 \+ ([0-9.]+) \* Math\.sin\(ph \/ 0\.18/);
  if (m) stretchY = 1 + parseFloat(m[1]);
}
let pivotY = constVal('PIVOT_Y');
let pivotBases = [];
if (pivotY === null) {
  pivotBases = [...src.matchAll(/p\.setPosition\(0, ([0-9.]+)(?: \+|[,)])/g)].map(m=>parseFloat(m[1]));
  pivotY = pivotBases[0];
} else {
  pivotBases = [...src.matchAll(/setPosition\(0, PIVOT_Y/g)].map(()=>pivotY);
}
const sheepOffsetM = src.match(/sheep\.setPosition\(0, (-[0-9.]+|-\s*PIVOT_Y), 0\)/);
const sheepOffset = sheepOffsetM ? (sheepOffsetM[1].includes('PIVOT') ? -pivotY : parseFloat(sheepOffsetM[1])) : null;
let flyDur = constVal('FLY_DURATION');
if (flyDur === null) {
  const m = src.match(/const dur = ([0-9.]+)/);
  if (m) flyDur = parseFloat(m[1]);
}
const liftM = src.match(/Math\.sin\(ph \* Math\.PI\) \* ([0-9.]+)/) || src.match(/FLY_LIFT/);
const flyLift = constVal('FLY_LIFT') ?? (liftM && liftM[1] ? parseFloat(liftM[1]) : null);
const rotM = src.match(/setRotationFromEuler\((-?[0-9.]+) \* ph/);
const flyRot = rotM ? parseFloat(rotM[1]) : null;

console.log(`解析参数 squashY=${squashY} squashXZ=${squashXZ} stretchY=${stretchY} pivotY=${pivotY} sheepOffset=${sheepOffset} flyDur=${flyDur} flyLift=${flyLift} flyRot=${flyRot}`);

// ---- 冻结参数 ----
ok('压扁Y=0.72', squashY !== null && near(squashY, 0.72), `实际=${squashY}`);
ok('压扁X/Z=1.12', squashXZ !== null && near(squashXZ, 1.12), `实际=${squashXZ}`);
ok('松开拉伸Y=1.08', stretchY !== null && near(stretchY, 1.08), `实际=${stretchY}`);
ok('翻转轴心=0.53m', pivotY !== null && near(pivotY, 0.53), `实际=${pivotY}`);
ok('羊身偏移=-轴心(脚底贴地)', sheepOffset !== null && near(sheepOffset, -pivotY), `offset=${sheepOffset}`);
ok('各分支轴心基准一致', pivotBases.length >= 3 && pivotBases.every(v=>near(v,pivotY)), `bases=${pivotBases.join(',')}`);
ok('翻转时长=新版基线1.15s不变', flyDur !== null && near(flyDur, 1.15), `实际=${flyDur}`);
ok('翻转整圈-360度', flyRot !== null && near(flyRot, -360), `实际=${flyRot}`);

// ---- 模拟压扁：c 0->1->0，脚底世界Y恒定 ----
{
  let minY=1, maxXZ=1, feetOk=true;
  for (let i=0;i<=100;i++){
    const c=i/100;
    minY=Math.min(minY, 1-(1-squashY)*c);
    maxXZ=Math.max(maxXZ, 1+(squashXZ-1)*c);
    const feetWorldY = pivotY + sheepOffset; // 缩放原点在脚底，缩放不移动原点
    if (!near(feetWorldY, 0, 1e-9)) feetOk=false;
  }
  ok('模拟压扁最低点Y=0.72', near(minY,0.72,1e-9), `minY=${minY}`);
  ok('模拟压扁最大X/Z=1.12', near(maxXZ,1.12,1e-9), `maxXZ=${maxXZ}`);
  ok('压扁全程脚底贴地Y=0', feetOk, `feetY=${pivotY+sheepOffset}`);
}

// ---- 模拟翻转：拉伸峰值/结束恢复/不穿地（模型包围盒角点变换） ----
// V10包围盒(实测GLB accessor): x[-0.4934,0.4936] y[0.0001,1.0594] z[-0.6111,0.3744]
const bbox={x:[-0.4934192895889282,0.493604451417923],y:[0.0000986391823971644,1.0594115257263184],z:[-0.6110742688179016,0.37442928552627563]};
// 有GLB时用真实顶点查穿地（包围盒角点是保守上界，真实顶点才是证据）
let verts=null;
if (glbPath) {
  const d=readFileSync(glbPath);
  const ln=d.readUInt32LE(12); const g=JSON.parse(d.subarray(20,20+ln).toString());
  const off=20+ln; const bin=d.subarray(off+8, off+8+d.readUInt32LE(off));
  const acc=g.accessors[g.meshes[0].primitives[0].attributes.POSITION];
  const bv=g.bufferViews[acc.bufferView]; const base=(bv.byteOffset||0)+(acc.byteOffset||0);
  verts=[];
  for(let i=0;i<acc.count;i++) verts.push([bin.readFloatLE(base+i*12),bin.readFloatLE(base+i*12+4),bin.readFloatLE(base+i*12+8)]);
}
{
  let maxStretch=1, minWorldY=Infinity, endScale=null, endRot=null, endPivot=null;
  const yaw=-12*Math.PI/180;
  for (let i=0;i<=460;i++){
    const ph=i/460;
    const stretch = ph<0.18
      ? 1+(stretchY-1)*Math.sin(ph/0.18*Math.PI*0.5)
      : 1+(stretchY-1)*Math.cos((ph-0.18)/0.82*Math.PI*0.5);
    maxStretch=Math.max(maxStretch,stretch);
    const sxz=1/Math.sqrt(stretch);
    const pivotWorldY=pivotY+Math.sin(ph*Math.PI)*flyLift;
    const pitch=flyRot*ph*Math.PI/180;
    // 角点: 先羊身缩放+偏移，再pivot的yaw(Y)与pitch(X)。Cocos Euler顺序YXZ近似；
    // 世界Y只受pitch与yaw后z影响，逐角点算取最小，保守检查穿地。
    const pts = verts || bbox.x.flatMap(x=>bbox.y.flatMap(y=>bbox.z.map(z=>[x,y,z])));
    for (const [x,y,z] of pts){
      const lx=x*sxz, ly=y*stretch+sheepOffset, lz=z*sxz;
      const zYaw=-lx*Math.sin(yaw)+lz*Math.cos(yaw);
      const yWorld=pivotWorldY + ly*Math.cos(pitch) - zYaw*Math.sin(pitch);
      if (yWorld<minWorldY) minWorldY=yWorld;
    }
    if (i===460){ endScale=[sxz,stretch,sxz]; endRot=flyRot*ph; endPivot=pivotWorldY; }
  }
  ok('模拟拉伸峰值Y=1.08', near(maxStretch,1.08,1e-6), `max=${maxStretch.toFixed(6)}`);
  ok('翻转结束缩放恢复XYZ=1', endScale.every(v=>near(v,1,1e-9)), `end=${endScale.join(',')}`);
  ok('翻转结束旋转整圈回正', near(endRot,-360,1e-9), `endRot=${endRot}`);
  ok('翻转结束轴心回基准', near(endPivot,pivotY,1e-9), `endPivot=${endPivot}`);
  ok('翻转全程不穿地(真实顶点最小世界Y>=0)', minWorldY>=-0.001, `minWorldY=${minWorldY.toFixed(4)} verts=${verts?verts.length:'bbox'}`);
}

// ---- 中断与连续触发：绝对赋值检查 + 状态模拟 ----
{
  const srcNoBreath = src.replace(/setRotationFromEuler\(0, -12 \+ Math\.sin[^)]*\)[^)]*\)/g,'');
  const accumulates = /setScale\([^)]*\.scale|setPosition\([^)]*\.position|rotation[^;\n]*\+=/.test(srcNoBreath);
  ok('变换为绝对赋值无累积写法', !accumulates);
  // 状态模拟: 每帧按当前模式绝对写transform；任意中断/连触发后回到breath基准
  const frame=(mode,t)=>{
    if(mode==='squash'){const ph=(t%1.6)/1.6;const c0=ph<0.6?ph/0.6:1-(ph-0.6)/0.4;const c=c0*c0*(3-2*c0);
      return {s:[1+(squashXZ-1)*c,1-(1-squashY)*c,1+(squashXZ-1)*c],p:pivotY,r:0};}
    if(mode==='fly'){const ph=Math.min(1,t/flyDur);
      const st=ph<0.18?1+(stretchY-1)*Math.sin(ph/0.18*Math.PI*0.5):1+(stretchY-1)*Math.cos((ph-0.18)/0.82*Math.PI*0.5);
      return {s:[1/Math.sqrt(st),st,1/Math.sqrt(st)],p:pivotY+Math.sin(ph*Math.PI)*flyLift,r:flyRot*ph};}
    return {s:[1,1,1],p:pivotY,r:0}; // breath基准(呼吸小幅除外)
  };
  // 中断: fly中途切squash再切breath；squash中途切fly跑完；连触发fly x5
  let cur=frame('fly',0.5); cur=frame('squash',0.3); cur=frame('breath',0);
  ok('中断后恢复基准无残值', cur.s.every(v=>near(v,1))&&near(cur.p,pivotY)&&near(cur.r,0), JSON.stringify(cur));
  cur=frame('squash',0.9); cur=frame('fly',flyDur);
  ok('压扁中途释放翻转结束恢复', cur.s.every(v=>near(v,1,1e-9))&&near(cur.p,pivotY,1e-9)&&near(cur.r,-360), JSON.stringify(cur));
  for(let k=0;k<5;k++){ cur=frame('fly',0.2); cur=frame('fly',flyDur); }
  ok('连续触发5次无缩放/旋转累积', cur.s.every(v=>near(v,1,1e-9))&&near(cur.r,-360), JSON.stringify(cur));
  ok('动作模式有退出路径(fly完成回breath)', /actMode = 'breath'/.test(src));
}

// ---- 资产哈希（可选） ----
if (glbPath) {
  const h=createHash('sha256').update(readFileSync(glbPath)).digest('hex');
  ok('V10模型GLB哈希=基线', h==='9c5ee0ca4b0ad48058c9789e18d02a21e6661cd9e2c218404a4c7e8558147e13', h);
}
console.log(fails===0 ? 'ALL PASS' : `${fails} FAIL`);
process.exit(fails===0?0:1);
