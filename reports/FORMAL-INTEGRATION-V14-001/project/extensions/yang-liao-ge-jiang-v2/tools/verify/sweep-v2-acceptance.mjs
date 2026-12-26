// P1 步骤 4：sheep-acceptance v1.1.1 专项测试（ChatGPT 独立复审 v1.1.0 Diff 后的两处缺陷；
// 另含 v1.1.0 三处缺陷的 59 项，全部保留）。
// 跑法：node tools/verify/sweep-v2-acceptance.mjs（不依赖 Creator、不依赖 dist，只测工具纯函数与 GLB 实测数据）。
// 覆盖缺陷：
//   ① E3 动画名精确匹配（main.js matchClipNames/e3Verdict）：相似名不得冒充，输出实际/缺失/重复/多余四类清单；
//   ② E6 三层组件区分（main.js evaluateE6）：容器无组件不判失败、运行时实例可取时检查实例组件、
//      不可取时标尚未验证并说明原因；源码扫查确认工具内无 addComponent 调用；
//   ③ scene.js 逐骨骼采样（analyzeBoneSamples/findBoneNodes）：以 GLB skin.joints 为准绳，
//      rotation/scale 变化能被检测到（旧 position-only 做法会漏检），非骨骼节点变化不计入结论，
//      采样异常标失败/尚未验证；另核三层架构代码依据（GameBootstrap/SheepView 源码事实）。
//   ⑥ v1.1.1 新增两组：
//      ⑥a E6a 缺失 Sheep 节点三态区分（evaluateE6 + sceneState）：容器存在无组件 → 通过；
//         场景已加载且要求 Sheep 但无节点 → 失败；场景未加载/无法确定且无节点 → 尚未验证；
//         sceneState 缺失按 unknown 处理，不得判通过；节点不存在 ≠ 节点是空容器；
//      ⑥b 动画采样 5 点（scene.js）：25% 偏转、50% 恢复的短暂动作，新版 5 点采样能发现、
//         旧版 3 点采样（0%/50%/100%）会漏检；9 根骨骼 × 5 个采样点原始数据逐点保留；
//         抽样不能替代完整动画视觉验收（scene.js 注释、技术方案、检测报告三处写明）。
// 不测编辑器运行：扩展在 Creator 内的实际执行、预览采样、Draw Call/帧率/内存/包体
// 全部须 Windows 端验证，见技术方案 U2/U4。

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseGlb, EXPECTED } from '../acceptance/glb-check.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const mainJs = require('../../extensions/sheep-acceptance/main.js');
const sceneJs = require('../../extensions/sheep-acceptance/scene.js');

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
  if (cond) { pass++; console.log(`  PASS ${name}`); }
  else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}
const approx = (a, b, tol) => Math.abs(a - b) <= tol;
const eqArr = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);

const EXPECTED_CLIPS = ['idle', 'charge', 'sprint', 'landing', 'respawn_sheepish', 'intro'];
const EXPECTED_JOINTS = ['Root', 'Body', 'Head', 'Ear_L', 'Ear_R', 'Leg_FL', 'Leg_FR', 'Leg_BL', 'Leg_BR'];

// ---------- ① E3 精确匹配 ----------
console.log('① E3 动画名精确匹配（matchClipNames / e3Verdict）');
{
  const sub = {};
  for (const c of EXPECTED_CLIPS) sub[`fluffy-sheep-v2/${c}`] = { type: 'cc.AnimationClip' };
  const m = mainJs.matchClipNames(sub, EXPECTED_CLIPS);
  check('E3-a 6 个精确名全中：缺失/重复/多余均为空', m.missing.length === 0 && m.duplicates.length === 0 && m.extra.length === 0, JSON.stringify(m));
  check('E3-a 实际名称与预期完全一致', eqArr([...m.actual].sort(), [...EXPECTED_CLIPS].sort()), JSON.stringify(m.actual));
  check('E3-a 判定为通过', mainJs.e3Verdict(m) === '通过');
}
{
  // 相似名冒充：idle_loop / Idle / charge2 / intro_v2 只能进“多余”，不能算匹配。
  const sub = {
    'fluffy-sheep-v2/idle_loop': { type: 'cc.AnimationClip' },
    'fluffy-sheep-v2/Idle': { type: 'cc.AnimationClip' },
    'fluffy-sheep-v2/charge2': { type: 'cc.AnimationClip' },
    'fluffy-sheep-v2/intro_v2': { type: 'cc.AnimationClip' },
    'fluffy-sheep-v2/landing': { type: 'cc.AnimationClip' },
    'fluffy-sheep-v2/sprint': { type: 'cc.AnimationClip' },
  };
  const m = mainJs.matchClipNames(sub, EXPECTED_CLIPS);
  check('E3-b 相似名不算匹配：idle/charge/respawn_sheepish/intro 在缺失清单里', eqArr([...m.missing].sort(), ['charge', 'idle', 'intro', 'respawn_sheepish']), JSON.stringify(m.missing));
  check('E3-b 相似名进多余清单：idle_loop/Idle/charge2/intro_v2', eqArr([...m.extra].sort(), ['Idle', 'charge2', 'idle_loop', 'intro_v2']), JSON.stringify(m.extra));
  check('E3-b 实际名称里没有 idle/charge/intro', !m.actual.includes('idle') && !m.actual.includes('charge') && !m.actual.includes('intro'));
  check('E3-b 缺失 → 判定为失败', mainJs.e3Verdict(m) === '失败');
}
{
  const sub = {};
  for (const c of EXPECTED_CLIPS) sub[`a/${c}`] = { type: 'cc.AnimationClip' };
  sub['b/idle'] = { type: 'cc.AnimationClip' };
  const m = mainJs.matchClipNames(sub, EXPECTED_CLIPS);
  check('E3-c 同名出现在两个子资源里 → 重复清单含 idle', eqArr(m.duplicates, ['idle']), JSON.stringify(m.duplicates));
  check('E3-c 重复 → 判定为失败', mainJs.e3Verdict(m) === '失败');
}
{
  const sub = {};
  for (const c of EXPECTED_CLIPS) sub[c] = { type: 'cc.AnimationClip' };
  sub['fluffy-sheep-v2/idle_loop'] = { type: 'cc.AnimationClip' };
  sub['foo/bar'] = { type: 'cc.Mesh' };
  const m = mainJs.matchClipNames(sub, EXPECTED_CLIPS);
  check('E3-d 无斜杠的裸名 idle 也能精确匹配', m.actual.includes('idle') && m.missing.length === 0);
  check('E3-d 仅多余 idle_loop → 判定为警告（不是失败）', mainJs.e3Verdict(m) === '警告' && eqArr(m.extra, ['idle_loop']), JSON.stringify(m));
  check('E3-d 非 AnimationClip 类型子资源不计入实际名称', !m.actual.includes('bar') && m.actual.length === 7, JSON.stringify(m.actual));
}

// ---------- ② E6 三层组件区分 ----------
console.log('② E6 三层组件区分（evaluateE6）');
{
  // v1.1.1 修正：v1.1.0 的 `if (!sheepNode) 直接返回 E6a 通过` 是错误的，已废弃。
  // 节点不存在 ≠ 节点是空容器——三种情况必须区分，覆盖如下。
  const rMissing = mainJs.evaluateE6({ sheepNode: null, runtimeModel: null });
  check('E6-a1 sceneState 缺失 + 无 Sheep 节点：E6a 尚未验证（不得判通过）', rMissing[0].status === '尚未验证', JSON.stringify(rMissing[0]));
  check('E6-a1 detail 说明 sceneState 未提供、按 unknown 处理', rMissing[0].detail.includes('未提供') || rMissing[0].detail.includes('unknown'), rMissing[0].detail);
  const rLoaded = mainJs.evaluateE6({ sheepNode: null, runtimeModel: null, sceneState: 'loaded' });
  check('E6-a2 场景已加载且要求 Sheep、但无 Sheep 节点：E6a 失败', rLoaded[0].status === '失败', JSON.stringify(rLoaded[0]));
  check('E6-a2 detail 说明节点不存在 ≠ 空容器', rLoaded[0].detail.includes('节点不存在') && rLoaded[0].detail.includes('空容器'), rLoaded[0].detail);
  const rNotLoaded = mainJs.evaluateE6({ sheepNode: null, runtimeModel: null, sceneState: 'not-loaded' });
  check('E6-a3 场景未加载 + 无 Sheep 节点：E6a 尚未验证', rNotLoaded[0].status === '尚未验证', JSON.stringify(rNotLoaded[0]));
  const rUnknown = mainJs.evaluateE6({ sheepNode: null, runtimeModel: null, sceneState: 'unknown' });
  check('E6-a4 场景无法确定 + 无 Sheep 节点：E6a 尚未验证', rUnknown[0].status === '尚未验证', JSON.stringify(rUnknown[0]));
  const rBadState = mainJs.evaluateE6({ sheepNode: null, runtimeModel: null, sceneState: 'whatever' });
  check('E6-a5 sceneState 非法值按 unknown 处理：E6a 尚未验证（不得判通过）', rBadState[0].status === '尚未验证', JSON.stringify(rBadState[0]));
  check('E6-b 无 Sheep 节点时 E6b 尚未验证并说明 GameBootstrap 运行时添加', rMissing[1].status === '尚未验证' && rMissing[1].detail.includes('GameBootstrap'));
  check('E6-c 无运行时实例：E6c 尚未验证并说明 resources.load/FluffySheepModel', rMissing[2].status === '尚未验证' && rMissing[2].detail.includes('FluffySheepModel'));
  check('E6-a 五种无节点输入里没有判通过的，loaded 一项判失败', [rMissing[0], rLoaded[0], rNotLoaded[0], rUnknown[0], rBadState[0]].every((x) => x.status !== '通过') && rLoaded[0].status === '失败', JSON.stringify([rMissing[0].status, rLoaded[0].status, rNotLoaded[0].status, rUnknown[0].status]));
}
{
  // 核心回归：容器是空节点、无任何组件——旧做法判失败，新做法必须判通过（v1.1.0 结论保留）。
  // 前提输入写清：sceneState='loaded'（场景已加载，容器存在）。
  const sheepNode = { name: 'Sheep', __comps__: [], children: [] };
  const r = mainJs.evaluateE6({ sheepNode, runtimeModel: null, sceneState: 'loaded' });
  check('E6-d 容器空节点无组件：E6a 通过（绝不判失败）', r[0].status === '通过', JSON.stringify(r[0]));
  check('E6-d 三项里没有失败', r.every((x) => x.status !== '失败'), JSON.stringify(r.map((x) => x.status)));
}
{
  const sheepNode = { name: 'Sheep', __comps__: [{ __type__: 'cc.SkeletalAnimation' }], children: [] };
  const r = mainJs.evaluateE6({ sheepNode, runtimeModel: null, sceneState: 'loaded' });
  check('E6-e 容器上意外出现 SkeletalAnimation：E6a 警告（不判通过、不判失败、不删除）', r[0].status === '警告', JSON.stringify(r[0]));
}
{
  const sheepNode = { name: 'Sheep', __comps__: [{ __type__: 'cc.SheepView' }], children: [] };
  const r = mainJs.evaluateE6({ sheepNode, runtimeModel: null, sceneState: 'loaded' });
  check('E6-f SheepView 已在 dump 里：E6b 通过', r[1].status === '通过');
}
{
  const mkModel = (withSkel) => ({
    name: 'FluffySheepModel',
    __comps__: [],
    children: withSkel
      ? [{ name: 'FluffySheep', __comps__: [{ __type__: 'cc.SkeletalAnimation' }], children: [] }]
      : [{ name: 'FluffySheep', __comps__: [], children: [] }],
  });
  const sheepNode = { name: 'Sheep', __comps__: [], children: [] };
  const rOk = mainJs.evaluateE6({ sheepNode, runtimeModel: mkModel(true), sceneState: 'loaded' });
  check('E6-g 运行时实例子树上有 SkeletalAnimation：E6c 通过', rOk[2].status === '通过', JSON.stringify(rOk[2]));
  const rBad = mainJs.evaluateE6({ sheepNode, runtimeModel: mkModel(false), sceneState: 'loaded' });
  check('E6-g 运行时实例存在但无组件：E6c 失败', rBad[2].status === '失败', JSON.stringify(rBad[2]));
  check('E6-g 实例检查只看实例子树：容器仍判通过', rBad[0].status === '通过');
}
{
  // 源码扫查：工具代码里不得有任何 addComponent 调用（注释除外）；扩展文件里不得残留 indexOf。
  const stripComments = (s) => s.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const mainSrc = stripComments(fs.readFileSync(path.join(ROOT, 'extensions/sheep-acceptance/main.js'), 'utf8'));
  const sceneSrc = stripComments(fs.readFileSync(path.join(ROOT, 'extensions/sheep-acceptance/scene.js'), 'utf8'));
  check('E6-h 工具代码（去注释后）无 addComponent 调用', !/addComponent\s*\(/.test(mainSrc) && !/addComponent\s*\(/.test(sceneSrc));
  check('E6-h 扩展文件无 .indexOf( 残留', !mainSrc.includes('.indexOf(') && !sceneSrc.includes('.indexOf('));
  check('E6-h scene.js 已无 collectPositions 函数定义', !/function\s+collectPositions/.test(sceneSrc));
}

// ---------- ③ scene.js 逐骨骼采样 ----------
console.log('③ scene.js 逐骨骼采样（analyzeBoneSamples / findBoneNodes）');
{
  const glb = parseGlb(path.join(ROOT, 'assets/resources/sheep/fluffy-sheep-v2.glb'));
  check('SMP-a GLB skin.joints 与 EXPECTED_JOINTS 完全一致（顺序一致）', eqArr(glb.jointNames, EXPECTED_JOINTS), JSON.stringify(glb.jointNames));
  check('SMP-a scene.js 导出的 EXPECTED_JOINTS 与 GLB 一致', eqArr(sceneJs.EXPECTED_JOINTS, EXPECTED_JOINTS));
  check('SMP-a glb-check EXPECTED.jointNames 与 GLB 一致', eqArr(EXPECTED.jointNames, EXPECTED_JOINTS));
}
{
  // v1.0.0 旧做法的参照实现：只比 position（用于对比，证明旧做法漏检）。
  const oldPositionOnlyChanged = (boneSamples) => {
    let changed = 0;
    for (const b of boneSamples) {
      const s = b.samples;
      for (let i = 1; i < s.length; i++) {
        const d = Math.abs(s[i].pos[0] - s[0].pos[0]) + Math.abs(s[i].pos[1] - s[0].pos[1]) + Math.abs(s[i].pos[2] - s[0].pos[2]);
        if (d > 1e-6) { changed++; break; }
      }
    }
    return changed;
  };
  const rotOnly = [{
    name: 'Body',
    samples: [
      { t: 0, pos: [0, 0.52, 0], rotEuler: [0, 0, 0], rotQuat: [0, 0, 0, 1], scale: [1, 1, 1] },
      { t: 0.5, pos: [0, 0.52, 0], rotEuler: [0, 15, 0], rotQuat: [0, 0.130526, 0, 0.991445], scale: [1, 1, 1] },
      { t: 1, pos: [0, 0.52, 0], rotEuler: [0, 30, 0], rotQuat: [0, 0.258819, 0, 0.965926], scale: [1, 1, 1] },
    ],
  }];
  const res = sceneJs.analyzeBoneSamples(rotOnly);
  check('SMP-b 只有 rotation 变化、position 不变：新做法检出 driven', res.bones[0].driven === true && res.drivenBoneCount === 1, JSON.stringify(res.bones[0]));
  check('SMP-b 旋转变化量约 30°', approx(res.bones[0].maxDeltaRotDeg, 30, 0.01), String(res.bones[0].maxDeltaRotDeg));
  check('SMP-b 位移变化量约 0', approx(res.bones[0].maxDeltaPos, 0, 1e-9), String(res.bones[0].maxDeltaPos));
  check('SMP-b 旧 position-only 做法漏检（变化骨骼 0 根）', oldPositionOnlyChanged(rotOnly) === 0);
}
{
  const scaleOnly = [{
    name: 'Leg_FL',
    samples: [
      { t: 0, pos: [0.1, 0.1, 0.1], rotEuler: [0, 0, 0], rotQuat: [0, 0, 0, 1], scale: [1, 1, 1] },
      { t: 1, pos: [0.1, 0.1, 0.1], rotEuler: [0, 0, 0], rotQuat: [0, 0, 0, 1], scale: [1.2, 0.9, 1] },
    ],
  }];
  const res = sceneJs.analyzeBoneSamples(scaleOnly);
  check('SMP-c 只有 scale 变化：新做法检出 driven，缩放变化量约 0.2', res.bones[0].driven === true && approx(res.bones[0].maxDeltaScale, 0.2, 1e-9), JSON.stringify(res.bones[0]));
  const posOnly = [{
    name: 'Root',
    samples: [
      { t: 0, pos: [0, 0, 0], rotEuler: [0, 0, 0], rotQuat: [0, 0, 0, 1], scale: [1, 1, 1] },
      { t: 1, pos: [0.05, 0, 0], rotEuler: [0, 0, 0], rotQuat: [0, 0, 0, 1], scale: [1, 1, 1] },
    ],
  }];
  const res2 = sceneJs.analyzeBoneSamples(posOnly);
  check('SMP-c 只有 position 变化：新做法同样检出 driven', res2.bones[0].driven === true && approx(res2.bones[0].maxDeltaPos, 0.05, 1e-9));
}
{
  const still = [{
    name: 'Ear_L',
    samples: [
      { t: 0, pos: [0, 0.9, 0.1], rotEuler: [0, 0, 0], rotQuat: [0, 0, 0, 1], scale: [1, 1, 1] },
      { t: 1, pos: [0, 0.9, 0.1], rotEuler: [0, 0, 0], rotQuat: [0, 0, 0, 1], scale: [1, 1, 1] },
    ],
  }];
  const res = sceneJs.analyzeBoneSamples(still);
  check('SMP-d 全程不动的骨骼：driven=false，三项变化量均为 0', res.bones[0].driven === false && res.bones[0].maxDeltaPos === 0 && res.bones[0].maxDeltaRotDeg === 0 && res.bones[0].maxDeltaScale === 0);
  const nanBone = [{
    name: 'Head',
    samples: [
      { t: 0, pos: [0, 0.9, 0.3], rotEuler: [0, 0, 0], rotQuat: [0, 0, 0, 1], scale: [1, 1, 1] },
      { t: 1, pos: [NaN, 0.9, 0.3], rotEuler: [0, 0, 0], rotQuat: [0, 0, 0, 1], scale: [1, 1, 1] },
    ],
  }];
  const resNaN = sceneJs.analyzeBoneSamples(nanBone);
  check('SMP-d 采样值含 NaN：标 error、不判 driven', resNaN.bones[0].error !== null && resNaN.bones[0].driven === false && resNaN.errors.length === 1, JSON.stringify(resNaN.bones[0]));
  const onePoint = [{ name: 'Body', samples: [{ t: 0, pos: [0, 0, 0], rotEuler: [0, 0, 0], rotQuat: [0, 0, 0, 1], scale: [1, 1, 1] }] }];
  const resOne = sceneJs.analyzeBoneSamples(onePoint);
  check('SMP-d 采样点不足（<2）：标 error、不判 driven', resOne.bones[0].error !== null && resOne.bones[0].driven === false);
}
{
  // findBoneNodes：假树里混入网格等非骨骼节点，只认 9 根骨骼。
  const fakeTree = {
    name: 'FluffySheep', children: [
      { name: 'SheepArmature', children: [
        { name: 'Root', children: [
          { name: 'Body', children: [
            { name: 'Head', children: [] },
            { name: 'Ear_L', children: [] },
            { name: 'Ear_R', children: [] },
            { name: 'Leg_FL', children: [] },
            { name: 'Leg_FR', children: [] },
            { name: 'Leg_BL', children: [] },
            { name: 'Leg_BR', children: [] },
            { name: 'CurlsBody', children: [] },
            { name: 'SmileCurve', children: [] },
          ] },
        ] },
      ] },
      { name: 'CurlsHead', children: [] },
    ],
  };
  const found = sceneJs.findBoneNodes(fakeTree);
  check('SMP-e 假树找骨骼：恰好 9 根，名字与 GLB 一致', found.bones.length === 9 && eqArr(found.bones.map((b) => b.name), EXPECTED_JOINTS), JSON.stringify(found.bones.map((b) => b.name)));
  check('SMP-e 网格节点（CurlsBody/SmileCurve/CurlsHead）不被当成骨骼', found.missing.length === 0 && found.duplicates.length === 0);
  const missingTree = { name: 'FluffySheep', children: [{ name: 'Root', children: [{ name: 'Body', children: [] }] }] };
  const foundMiss = sceneJs.findBoneNodes(missingTree);
  check('SMP-e 缺骨骼时 missing 清单正确（含 Head/Ear_L 等 7 根）', foundMiss.missing.length === 7 && foundMiss.missing.includes('Head') && foundMiss.missing.includes('Leg_BR'), JSON.stringify(foundMiss.missing));
  const dupTree = { name: 'FluffySheep', children: [{ name: 'Root', children: [] }, { name: 'Root', children: [] }] };
  const foundDup = sceneJs.findBoneNodes(dupTree);
  check('SMP-e 重复骨骼名进 duplicates 清单', eqArr(foundDup.duplicates, ['Root']), JSON.stringify(foundDup.duplicates));
}
{
  // evaluateSamplingResult：采样异常不得判通过。
  check('SMP-f sampleResult 为 null：R1 尚未验证', mainJs.evaluateSamplingResult(null).r1Status === '尚未验证');
  check('SMP-f 环境原因（severity=unverified）：R1 尚未验证', mainJs.evaluateSamplingResult({ ok: false, severity: 'unverified', error: 'resources.load 失败' }).r1Status === '尚未验证');
  check('SMP-f 模型结构原因（severity=fail）：R1 失败', mainJs.evaluateSamplingResult({ ok: false, severity: 'fail', error: '骨骼节点与 GLB skin.joints 不符' }).r1Status === '失败');
  const okClips = {
    ok: true, joints: EXPECTED_JOINTS, boneCount: 9,
    clips: EXPECTED_CLIPS.map((n) => ({ name: n, exists: true, duration: 1, wrapMode: 2, wrapModeName: 'Loop', bones: [{ name: 'Body', maxDeltaRotDeg: 10, maxDeltaPos: 0.01, maxDeltaScale: 0 }], drivenBoneCount: 9, totalBones: 9, drivesBones: true, error: null })),
  };
  check('SMP-f 6 动画全部驱动且无异常：R1 通过', mainJs.evaluateSamplingResult(okClips).r1Status === '通过');
  const errClip = JSON.parse(JSON.stringify(okClips));
  errClip.clips[0].error = '采样抛错：x';
  errClip.clips[0].drivesBones = false;
  check('SMP-f 某动画采样异常：R1 失败（不判通过）', mainJs.evaluateSamplingResult(errClip).r1Status === '失败');
  const missingClip = JSON.parse(JSON.stringify(okClips));
  missingClip.clips[1] = { name: 'charge', exists: false };
  check('SMP-f 某动画 getState 不存在：R1 失败', mainJs.evaluateSamplingResult(missingClip).r1Status === '失败');
  const notDriven = JSON.parse(JSON.stringify(okClips));
  notDriven.clips[2].drivesBones = false;
  notDriven.clips[2].drivenBoneCount = 0;
  check('SMP-f 某动画骨骼未被驱动：R1 失败', mainJs.evaluateSamplingResult(notDriven).r1Status === '失败');
  check('SMP-f R1 通过时 R2 也通过并给出 wrapMode 实测值', mainJs.evaluateSamplingResult(okClips).r2Status === '通过' && mainJs.evaluateSamplingResult(okClips).r2Detail.includes('wrapMode=2'));
}

// ---------- ⑥ v1.1.1 新增：动画采样 5 点（0%/25%/50%/75%/100%） ----------
console.log('⑥ 动画采样 5 点（scene.js v1.1.1，旧 3 点漏检对照）');
{
  // 短暂动作：Body 骨骼在 25% 时绕 Y 偏转 30°，50% 时恢复原值（0°），其余时刻不动。
  // 旧版 3 点采样（0%/50%/100%）三个时刻全是原值 → 判“无变化”；新版 5 点采样能发现 25% 的偏转。
  const q30 = [0, 0.258819, 0, 0.965926]; // 绕 Y 30° 的四元数
  const q0 = [0, 0, 0, 1];
  const mkSample = (t, q) => ({ t, pos: [0, 0.52, 0], rotEuler: [0, 0, 0], rotQuat: q, scale: [1, 1, 1] });
  const transient5 = [{
    name: 'Body',
    samples: [mkSample(0, q0), mkSample(0.25, q30), mkSample(0.5, q0), mkSample(0.75, q0), mkSample(1, q0)],
  }];
  const res5 = sceneJs.analyzeBoneSamples(transient5);
  check('SMP-g 25% 偏转 30°、50% 恢复：新版 5 点采样检出 driven', res5.bones[0].driven === true && res5.drivenBoneCount === 1, JSON.stringify(res5.bones[0]));
  check('SMP-g 新版 5 点采样：最大旋转变化量约 30°', approx(res5.bones[0].maxDeltaRotDeg, 30, 0.01), String(res5.bones[0].maxDeltaRotDeg));
  // 旧版 3 点采样对照：同一 analyzeBoneSamples、同一动画，只取 0%/50%/100% 三个时刻。
  const transient3 = [{
    name: 'Body',
    samples: [mkSample(0, q0), mkSample(0.5, q0), mkSample(1, q0)],
  }];
  const res3 = sceneJs.analyzeBoneSamples(transient3);
  check('SMP-g 旧版 3 点采样（0%/50%/100%）漏检：driven=false、最大旋转 0°', res3.bones[0].driven === false && res3.bones[0].maxDeltaRotDeg === 0, JSON.stringify(res3.bones[0]));
  check('SMP-g 新旧对照：同一函数、同一动画，只换采样点集合（5 点检出、3 点漏检）', res5.bones[0].driven === true && res3.bones[0].driven === false);
}
{
  // scene.js 源码级守卫：采样时刻确为 5 点（0%/25%/50%/75%/100%）。
  const sceneSrc = fs.readFileSync(path.join(ROOT, 'extensions/sheep-acceptance/scene.js'), 'utf8');
  check('SMP-h scene.js 采样含 25%/75% 时刻（duration*0.25 / duration*0.75）', sceneSrc.includes('duration * 0.25') && sceneSrc.includes('duration * 0.75'), '未找到 5 点采样代码');
  check('SMP-h scene.js 注释写明 5 个采样时刻 0%/25%/50%/75%/100%', sceneSrc.includes('0%/25%/50%/75%/100%'));
  check('SMP-h scene.js 注释写明抽样不能替代完整动画视觉验收', sceneSrc.includes('抽样不能替代完整动画视觉验收'));
  const mainSrc2 = fs.readFileSync(path.join(ROOT, 'extensions/sheep-acceptance/main.js'), 'utf8');
  check('SMP-h main.js 扩展报告模板同样写明抽样不能替代完整动画视觉验收', mainSrc2.includes('抽样不能替代完整动画视觉验收'));
}
{
  // 9 根骨骼 × 5 个采样点：原始数据逐点保留（每动画 × 每骨骼的 samples 数组原样在输出里）。
  const q0 = [0, 0, 0, 1];
  const all9 = EXPECTED_JOINTS.map((name, bi) => ({
    name,
    samples: [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      t, pos: [bi * 0.01, 0.5, 0], rotEuler: [0, 0, 0], rotQuat: q0, scale: [1, 1, 1],
    })),
  }));
  const res = sceneJs.analyzeBoneSamples(all9);
  check('SMP-i 9 根骨骼全部输出，无缺失', res.bones.length === 9 && res.totalBones === 9, JSON.stringify(res.bones.map((b) => b.name)));
  check('SMP-i 每根骨骼保留 5 个采样点原始数据（t=0/0.25/0.5/0.75/1）', res.bones.every((b) => b.samples.length === 5 && eqArr(b.samples.map((s) => s.t), [0, 0.25, 0.5, 0.75, 1])), JSON.stringify(res.bones[0].samples.map((s) => s.t)));
  check('SMP-i 全程不动的 9 根骨骼：drivenBoneCount=0、errors 为空', res.drivenBoneCount === 0 && res.errors.length === 0);
}

// ---------- ④ 三层架构代码依据（S16 的测试侧证据） ----------
console.log('④ 三层架构代码依据（GameBootstrap / SheepView 源码事实）');
{
  const gb = fs.readFileSync(path.join(ROOT, 'assets/scripts/components/GameBootstrap.ts'), 'utf8');
  const sv = fs.readFileSync(path.join(ROOT, 'assets/scripts/components/SheepView.ts'), 'utf8');
  check('ARC-a GameBootstrap.onLoad 运行时 addComponent(SheepView)', gb.includes('this.sheepNode.addComponent(SheepView)'));
  check('ARC-b SheepView 经 resources.load 动态加载 GLB', sv.includes('resources.load(SHEEP_MODEL_PATH, Prefab'));
  check('ARC-c 模型实例命名 FluffySheepModel 并挂在 Sheep 节点下', sv.includes("inst.name = 'FluffySheepModel'") && sv.includes('inst.parent = this.node'));
  check('ARC-d 实例上取 SkeletalAnimation 组件', sv.includes('inst.getComponent(SkeletalAnimation)'));
  check('ARC-e 模型未加载时保持白球（不静默无羊）', sv.includes('ensure3DBody()') && sv.includes('保持白球占位'));
}

// ---------- ⑤ 版本号同步（v1.1.1） ----------
console.log('⑤ 版本号同步（v1.1.1）');
{
  const acceptSrc = fs.readFileSync(path.join(ROOT, 'tools/acceptance/accept.mjs'), 'utf8');
  const mainSrc = fs.readFileSync(path.join(ROOT, 'extensions/sheep-acceptance/main.js'), 'utf8');
  const sceneSrc = fs.readFileSync(path.join(ROOT, 'extensions/sheep-acceptance/scene.js'), 'utf8');
  const readme = fs.readFileSync(path.join(ROOT, 'tools/acceptance/README.md'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'extensions/sheep-acceptance/package.json'), 'utf8'));
  check('VER-a accept.mjs TOOL_VERSION 为 1.1.1', acceptSrc.includes("TOOL_VERSION = '1.1.1'"));
  check('VER-b main.js TOOL_VERSION 为 1.1.1', mainSrc.includes("TOOL_VERSION = '1.1.1'"));
  check('VER-c package.json version 为 1.1.1', pkg.version === '1.1.1');
  check('VER-d README 标 v1.1.1 且写明两处修正（E6a 缺失节点、5 点采样）', readme.includes('v1.1.1') && readme.includes('E6a') && readme.includes('5 点'));
  check('VER-e scene.js 标 v1.1.1 且无旧 collectPositions', sceneSrc.includes('v1.1.1') && !/function\s+collectPositions/.test(sceneSrc));
  check('VER-f main.js evaluateE6 含 sceneState 三态区分（loaded/not-loaded/unknown）', mainSrc.includes('sceneState') && mainSrc.includes("'loaded'") && mainSrc.includes("'not-loaded'") && mainSrc.includes("'unknown'"));
  check('VER-g scene.js 采样时刻为 5 点且 README 写明抽样不能替代视觉验收', sceneSrc.includes('duration * 0.25') && sceneSrc.includes('duration * 0.75') && readme.includes('抽样不能替代完整动画视觉验收'));
}

console.log(`\nsweep-v2-acceptance: ${pass} 通过，${fail} 失败`);
process.exitCode = fail > 0 ? 1 : 0;
