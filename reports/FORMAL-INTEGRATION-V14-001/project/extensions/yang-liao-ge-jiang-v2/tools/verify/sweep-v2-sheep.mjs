// P1 步骤 4 阶段 5 修复扫测：蓬松羊 V2.0 接入第一关独立测试版本（SheepView 模型接管 + 5 动作 + intro）。
// 跑法：node tools/verify/sweep-v2-sheep.mjs（脚本开头先 tsc 编译，读 tools/verify/dist）。
// 背景（主线 A，2026-12-07）：只改测试工作区的 SheepView（+ mock/d.ts 桩），正式工程零改动。
// mock 能力说明：cc-mock.cjs 新增 Prefab/instantiate/SkeletalAnimation/AnimationState/
// WrapMode/Tween 静态方法桩与 resources._registerPrefab；Node.setScale 改为真实写 scale。
// 不测编辑器运行：GLB 导入、MeshRenderer 数、Draw Call、合批、内存、手机帧率、.meta 生成
// 全部须 Windows Creator 实测，见接入报告 §7。

import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import Module from 'node:module';

// 先编译，保证 dist 是最新代码
execSync('npx tsc -p tools/typecheck/tsconfig.json', { stdio: 'ignore' });

// 把 dist 里对 'cc' 的 require 劫持到桩上
const require = createRequire(import.meta.url);
const mockPath = require.resolve('./cc-mock.cjs');
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
    if (request === 'cc') return mockPath;
    return origResolve.call(this, request, ...args);
};
const cc = require('./cc-mock.cjs');
const { GameBootstrap } = require('./dist/scripts/components/GameBootstrap.js');
const { SheepView } = require('./dist/scripts/components/SheepView.js');
const { CameraRig } = require('./dist/scripts/components/CameraRig.js');
const { chargeFeedback, computeReleaseInput } = require('./dist/scripts/core/game-state.js');

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
    if (cond) { pass++; console.log(`  PASS ${name}`); }
    else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}
const approx = (a, b, tol) => Math.abs(a - b) <= tol;

const MODEL_PATH = 'sheep/fluffy-sheep-v2';
const CLIP_DURATIONS = { idle: 2.0, charge: 1.0, sprint: 1.0, landing: 0.75, respawn_sheepish: 1.5, intro: 1.5 };

// ---- mock Prefab：data 节点挂一个带 6 个 clip 的 SkeletalAnimation（与 GLB 实测一致） ----
function makeMockPrefab() {
    const prefab = new cc.Prefab();
    const root = new cc.Node('FluffySheep');
    const skel = root.addComponent(cc.SkeletalAnimation);
    skel.clips = Object.entries(CLIP_DURATIONS).map(([name, duration]) => ({ name, duration }));
    prefab.data = root;
    return { prefab, skel };
}

// ---- 搭一个最小“编辑器场景”（与 sweep-v2-flow.mjs 同款搭法） ----
function buildScene() {
    const gameNode = new cc.Node('Game');
    const sheepNode = new cc.Node('Sheep');
    const levelRoot = new cc.Node('LevelRoot');
    const mainCamera = new cc.Node('MainCamera');
    mainCamera.addComponent(cc.Camera);
    const canvas = new cc.Node('Canvas');
    const hudRoot = new cc.Node('HUD');
    hudRoot.parent = canvas;
    const labelNode = (name) => { const n = new cc.Node(name); n.addComponent(cc.Label); n.parent = hudRoot; return n; };
    const barNode = (name) => { const n = new cc.Node(name); n.addComponent(cc.ProgressBar); n.parent = hudRoot; return n; };
    const buttonNode = (name) => { const n = new cc.Node(name); n.addComponent(cc.Button); n.parent = hudRoot; return n; };
    labelNode('LevelLabel');
    labelNode('TeachingLabel');
    barNode('ChargeBar');
    labelNode('ChargeLabel');
    labelNode('WoolLabel');
    labelNode('ResultLabel');
    buttonNode('RetryButton');
    buttonNode('PauseButton');
    const bootstrap = new GameBootstrap();
    bootstrap.node = gameNode;
    bootstrap.sheepNode = sheepNode;
    bootstrap.levelRoot = levelRoot;
    bootstrap.mainCamera = mainCamera;
    bootstrap.hudRoot = hudRoot;
    bootstrap.onLoad();
    const flow = bootstrap['flow'];
    const rig = mainCamera.getComponent(CameraRig);
    rig.overview = false;
    rig.snap();
    // 记账桩 fx：只记录，不播真实特效（与 sweep-v2-flow.mjs 同款做法）。
    const fxCalls = [];
    flow['fx'] = {
        playEffect(e) { fxCalls.push({ method: 'playEffect', kind: e.kind }); },
        dust(x, y, intensity) { fxCalls.push({ method: 'dust', x, y, intensity }); },
        stars(x, y, intensity) { fxCalls.push({ method: 'stars', x, y, intensity }); },
        spring(x, y) { fxCalls.push({ method: 'spring', x, y }); },
        checkpoint(x, y) { fxCalls.push({ method: 'checkpoint', x, y }); },
        starCollected(x, y) { fxCalls.push({ method: 'starCollected', x, y }); },
        failFloat(reason, toCheckpoint, x, y) { fxCalls.push({ method: 'failFloat', reason, toCheckpoint, x, y }); },
    };
    return { bootstrap, flow, rig, sheepNode, fxCalls };
}

function fireTouch(type, x, y) {
    const h = cc.input._handlers[type];
    if (!h) throw new Error(`没有 ${type} 的订阅`);
    h.cb.call(h.target, new cc.EventTouch({ x, y }));
}
function runFrames(S, n, dt) {
    for (let i = 0; i < n; i++) {
        S.bootstrap.update(dt);
        S.rig.update(dt);
    }
}
// 触摸反推：找最接近目标 (dir, power) 的真实触点（sweep-v2-flow.mjs 同款算法的精简版）。
function findTouch(flow, dirDeg, power) {
    const th = (dirDeg * Math.PI) / 180;
    const wantDir = { x: Math.cos(th), y: Math.sin(th) };
    const sx = Math.max(60, Math.min(660, 360 + wantDir.x * 240));
    const sy = Math.max(60, Math.min(1220, 640 + wantDir.y * 240));
    const calc = (L, phi) => {
        const ex = sx + L * Math.cos(phi);
        const ey = sy + L * Math.sin(phi);
        if (ex < 0 || ex > 720 || ey < 0 || ey > 1280) return null;
        return computeReleaseInput(sx, sy, ex, ey, flow['currentCameraX'](), flow['screenSize'], flow['maxPull'], flow['currentCameraParams']());
    };
    const errOf = (r) => {
        if (!r) return Infinity;
        const dot = Math.max(-1, Math.min(1, r.launch.dir.x * wantDir.x + r.launch.dir.y * wantDir.y));
        return Math.acos(dot) * 200 + Math.abs(r.feedback.power - power) * 100;
    };
    let bestL = 100;
    let bestPhi = Math.atan2(-wantDir.y, -wantDir.x);
    let bestErr = Infinity;
    for (let d = 0; d < 360; d += 5) {
        const phi = (d * Math.PI) / 180;
        for (let L = 20; L <= 600; L += 20) {
            const e = errOf(calc(L, phi));
            if (e < bestErr) { bestErr = e; bestL = L; bestPhi = phi; }
        }
    }
    for (const [stepL, stepPhi] of [[10, 0.05], [5, 0.02], [2, 0.01], [1, 0.005], [0.5, 0.002], [0.2, 0.001], [0.1, 0.0005]]) {
        let improved = true;
        while (improved) {
            improved = false;
            for (const [dL, dPhi] of [[stepL, 0], [-stepL, 0], [0, stepPhi], [0, -stepPhi]]) {
                const e = errOf(calc(bestL + dL, bestPhi + dPhi));
                if (e < bestErr - 1e-9) { bestErr = e; bestL += dL; bestPhi += dPhi; improved = true; }
            }
        }
    }
    const ex = sx + bestL * Math.cos(bestPhi);
    const ey = sy + bestL * Math.sin(bestPhi);
    return { sx, sy, ex, ey };
}

/** 建一个带模型的场景（每组一个新 prefab，调用日志互不干扰） */
function sceneWithModel() {
    SheepView.introPlayed = false;
    const { prefab } = makeMockPrefab();
    cc.resources._registerPrefab(MODEL_PATH, prefab);
    const S = buildScene();
    S.sheep = S.sheepNode.getComponent(SheepView);
    S.modelNode = S.sheepNode.getChildByName('FluffySheepModel');
    S.skel = S.modelNode ? S.modelNode.getComponent(cc.SkeletalAnimation) : null;
    return S;
}
/** 同上，但不重置 introPlayed（②-d：同会话第二只羊须沿用已播过的标志）。
 *  必须换新 prefab：mock 的 instantiate 浅拷贝组件，_calls 日志数组与 prefab 上的
 *  组件共享，复用同一 prefab 会把上一场景的 play('intro') 也数进来。 */
function sceneWithModelKeepIntro() {
    const { prefab } = makeMockPrefab();
    cc.resources._registerPrefab(MODEL_PATH, prefab);
    const S = buildScene();
    S.sheep = S.sheepNode.getComponent(SheepView);
    S.modelNode = S.sheepNode.getChildByName('FluffySheepModel');
    S.skel = S.modelNode ? S.modelNode.getComponent(cc.SkeletalAnimation) : null;
    return S;
}
/** 建一个无模型的场景（白球回退） */
function sceneWithoutModel() {
    cc.resources._unregisterPrefab(MODEL_PATH);
    const S = buildScene();
    S.sheep = S.sheepNode.getComponent(SheepView);
    S.modelNode = S.sheepNode.getChildByName('FluffySheepModel');
    S.skel = null;
    return S;
}
const callsOf = (skel, method, name) => skel._calls.filter((c) => c[0] === method && (name === undefined || c[1] === name));
const countCalls = (skel, method, name) => callsOf(skel, method, name).length;

// ---- ① 模型加载与替换 ----
{
    const S = sceneWithModel();
    check('①-a 模型节点已挂载（FluffySheepModel）', S.modelNode !== null);
    check('①-b 白球已摘除（模型与球体不同时出现）', S.sheepNode.getChildByName('Sheep3DBody') === null);
    check('①-c 模型节点缩放 60.71', S.modelNode && approx(S.modelNode.scale.x, 60.71, 1e-9) && approx(S.modelNode.scale.y, 60.71, 1e-9) && approx(S.modelNode.scale.z, 60.71, 1e-9),
        S.modelNode ? `scale=(${S.modelNode.scale.x},${S.modelNode.scale.y},${S.modelNode.scale.z})` : '无模型节点');
    check('①-d 模型节点相对 Sheep 节点位置 (0,0,0)', S.modelNode && S.modelNode.position.x === 0 && S.modelNode.position.y === 0 && S.modelNode.position.z === 0);
    check('①-e resources.load 请求过 sheep/fluffy-sheep-v2', cc.resources._loads.includes(MODEL_PATH));
    check('①-f modelReady 为 true', S.sheep['modelReady'] === true);
    check('①-g wrapMode：idle/sprint 循环，其余一次',
        S.skel.getState('idle').wrapMode === cc.WrapMode.Loop
        && S.skel.getState('sprint').wrapMode === cc.WrapMode.Loop
        && S.skel.getState('charge').wrapMode === cc.WrapMode.Normal
        && S.skel.getState('landing').wrapMode === cc.WrapMode.Normal
        && S.skel.getState('respawn_sheepish').wrapMode === cc.WrapMode.Normal
        && S.skel.getState('intro').wrapMode === cc.WrapMode.Normal);
}

// ---- ② 开局 intro ----
{
    const S = sceneWithModel();
    check('②-a 首次加载播 intro（play intro，fade 0）', countCalls(S.skel, 'play', 'intro') === 1);
    check('②-b introPlayed 静态标志已置位', SheepView.introPlayed === true);
    check('②-c intro 播完（FINISHED）切回 idle', (() => {
        S.skel._emit('finished');
        return countCalls(S.skel, 'crossFade', 'idle') === 1;
    })());
    // 同会话第二个 SheepView 不再播 intro，改为 idle
    const S2 = sceneWithModelKeepIntro();
    const skel2 = S2.skel;
    check('②-d 同会话第二只羊不播 intro、直接 idle',
        countCalls(skel2, 'play', 'intro') === 0 && countCalls(skel2, 'play', 'idle') === 1);
}

// ---- ③ 蓄力采样 ----
{
    const S = sceneWithModel();
    const chargeState = S.skel.getState('charge');
    S.sheep.applyCharge(chargeFeedback(130, 260)); // power 0.5
    check('③-a 蓄力 0.5：charge 态已暂停', chargeState.isPaused === true);
    check('③-b 蓄力 0.5：setTime(0.5 × 1.0s)', chargeState._calls.some((c) => c[0] === 'setTime' && approx(c[1], 0.5, 1e-9)),
        `setTime 记录=${JSON.stringify(chargeState._calls.filter((c) => c[0] === 'setTime'))}`);
    check('③-c 蓄力 0.5：sample() 按当前 time 采样', chargeState._calls.some((c) => c[0] === 'sample' && approx(c[1], 0.5, 1e-9)));
    check('③-d 蓄力 1.0：setTime(1.0)，不重复 play charge', (() => {
        S.sheep.applyCharge(chargeFeedback(260, 260)); // power 1.0
        return chargeState._calls.some((c) => c[0] === 'setTime' && approx(c[1], 1.0, 1e-9))
            && countCalls(S.skel, 'play', 'charge') === 1;
    })());
    check('③-e 蓄力 0：切回 idle', (() => {
        S.sheep.applyCharge(chargeFeedback(0));
        return countCalls(S.skel, 'crossFade', 'idle') >= 1;
    })());
    check('③-f 模型分支不碰根节点 angle/scale', S.sheepNode.angle === 0 && S.sheepNode.scale.x === 1 && S.sheepNode.scale.y === 1,
        `angle=${S.sheepNode.angle} scale=(${S.sheepNode.scale.x},${S.sheepNode.scale.y})`);
    // 首次触摸打断 intro：intro 播放中触摸，FINISHED 不再切 idle
    const S2 = sceneWithModel();
    const idleBefore = countCalls(S2.skel, 'crossFade', 'idle');
    S2.sheep.applyCharge(chargeFeedback(130, 260));
    check('③-g 首次触摸打断 intro（当前 clip 变为 charge）', S2.skel._current === 'charge');
    S2.skel._emit('finished');
    check('③-h intro 被打断后 FINISHED 不再切 idle', countCalls(S2.skel, 'crossFade', 'idle') === idleBefore);
}

// ---- ④ 冲刺 / 落地 / 重生 ----
{
    const S = sceneWithModel();
    S.sheep.onLaunch();
    check('④-a 松手冲刺播 sprint（循环），根节点回正', countCalls(S.skel, 'crossFade', 'sprint') === 1 && S.sheepNode.angle === 0);
    S.sheep.onLand();
    check('④-b 落地播 landing 一次', countCalls(S.skel, 'crossFade', 'landing') === 1);
    S.skel._emit('finished');
    check('④-c landing 播完切回 sprint', countCalls(S.skel, 'crossFade', 'sprint') === 2);
    S.sheep.onLose();
    check('④-d 失败播 respawn_sheepish，根节点回正（不是 -12°）',
        countCalls(S.skel, 'crossFade', 'respawn_sheepish') === 1 && S.sheepNode.angle === 0);
    S.skel._emit('finished');
    check('④-e respawn 播完切回 idle', countCalls(S.skel, 'crossFade', 'idle') === 1);
    // 停稳续拉
    S.sheep.onLaunch();
    S.sheep.onStopResume();
    check('④-f 停稳续拉切回 idle', S.skel._current === 'idle');
    // 弹簧：landing 期间切回 sprint；sprint 期间不重复切
    S.sheep.onLaunch();
    S.sheep.onLand();
    const sprintBefore = countCalls(S.skel, 'crossFade', 'sprint');
    S.sheep.onSpring();
    check('④-g 弹簧在 landing 期间切回 sprint', countCalls(S.skel, 'crossFade', 'sprint') === sprintBefore + 1);
    const sprintAfter = countCalls(S.skel, 'crossFade', 'sprint');
    S.sheep.onSpring();
    check('④-h 弹簧在 sprint 期间不重复切', countCalls(S.skel, 'crossFade', 'sprint') === sprintAfter);
    // 胜利：sprint 循环须停掉，切 idle
    S.sheep.onLaunch();
    S.sheep.onWin();
    check('④-i 胜利切回 idle（sprint 循环不再继续）', S.skel._current === 'idle');
}

// ---- ⑤ 白球回退 ----
{
    const S = sceneWithoutModel();
    check('⑤-a 未注册 prefab：白球保留、无模型', S.sheepNode.getChildByName('Sheep3DBody') !== null && S.modelNode === null);
    check('⑤-b 未注册 prefab：modelReady 为 false', S.sheep['modelReady'] === false);
    S.sheep.update(0.1);
    const fb = chargeFeedback(130, 260); // power 0.5，leanBackDeg 11
    S.sheep.applyCharge(fb);
    const expectedShake = 1 + fb.woolShake * 0.06 * Math.sin(0.1 * 30);
    check('⑤-c 白球蓄力仍改 angle（-11°）', S.sheepNode.angle === -fb.leanBackDeg, `angle=${S.sheepNode.angle} leanBackDeg=${fb.leanBackDeg}`);
    check('⑤-d 白球蓄力仍改 scale（脉冲）', approx(S.sheepNode.scale.x, expectedShake, 1e-9) && approx(S.sheepNode.scale.y, 2 - expectedShake, 1e-9),
        `scale=(${S.sheepNode.scale.x},${S.sheepNode.scale.y}) 期望=(${expectedShake},${2 - expectedShake})`);
    S.sheep.onLose();
    check('⑤-e 白球失败 angle -12°', S.sheepNode.angle === -12);
    // data=null 的 prefab：同样回退白球，不抛错
    const badPrefab = new cc.Prefab();
    badPrefab.data = null;
    cc.resources._registerPrefab(MODEL_PATH, badPrefab);
    let noThrow = true;
    let S2 = null;
    try {
        S2 = buildScene();
    } catch (e) {
        noThrow = false;
    }
    check('⑤-f data=null 的 prefab 不抛错、白球保留',
        noThrow && S2 && S2.sheepNode.getChildByName('Sheep3DBody') !== null && S2.sheepNode.getChildByName('FluffySheepModel') === null);
    // 白球下 onLaunch/onLand/onLose 不抛错（无 modelAnim 时全是 no-op 分支）
    const S3 = sceneWithoutModel();
    let noThrow2 = true;
    try {
        S3.sheep.onLaunch();
        S3.sheep.onLand();
        S3.sheep.onLose();
        S3.sheep.onWin();
        S3.sheep.onStopResume();
    } catch (e) {
        noThrow2 = false;
    }
    check('⑤-g 白球下各动作方法不抛错', noThrow2);
}

// ---- ⑥ API 形态守卫（文档修正的凭据） ----
{
    const S = sceneWithModel();
    check('⑥-a Tween.stopAllByTarget 是静态方法', typeof cc.Tween.stopAllByTarget === 'function');
    check('⑥-b tween.stopAllByTarget 不存在（工具函数无静态方法）', typeof cc.tween.stopAllByTarget === 'undefined');
    check('⑥-c 组件上无 sample 方法（sample 只在 AnimationState 上）',
        typeof S.skel.sample === 'undefined'
        && typeof S.skel.getState('charge').sample === 'function'
        && typeof S.skel.getState('charge').setTime === 'function');
    check('⑥-d getState(不存在的名字) 返回 null', S.skel.getState('nope') === null);
    check('⑥-e SkeletalAnimation.EventType.FINISHED 为 finished', cc.SkeletalAnimation.EventType.FINISHED === 'finished');
}

// ---- ⑦ GameFlow 联动（真实触摸走完全程：charge → sprint → 落地 → 结算；
//      同一输入在白球版与模型版跑两遍，落点必须完全一致——模型只换表现，不碰物理） ----
{
    // 先跑白球版，记下落点
    const B = sceneWithoutModel();
    const touch = findTouch(B.flow, 45, 0.5);
    fireTouch('touch-start', touch.sx, touch.sy);
    fireTouch('touch-move', touch.ex, touch.ey);
    fireTouch('touch-end', touch.ex, touch.ey);
    let framesB = 0;
    while (B.flow['phase'] === 'sprint' && framesB < 400) {
        runFrames(B, 1, 1 / 60);
        framesB++;
    }
    const ballPos = { ...B.flow['pos'] };
    const ballPhase = B.flow['phase'];
    // 再跑模型版，用同一组触摸坐标
    const S = sceneWithModel();
    fireTouch('touch-start', touch.sx, touch.sy);
    fireTouch('touch-move', touch.ex, touch.ey);
    const chargeState = S.skel.getState('charge');
    check('⑦-a 真实触摸蓄力：charge 已采样（time>0 且已暂停）', chargeState.time > 0 && chargeState.isPaused === true,
        `time=${chargeState.time} paused=${chargeState.isPaused}`);
    check('⑦-b 真实触摸蓄力：intro 已被打断（当前 clip 为 charge）', S.skel._current === 'charge');
    fireTouch('touch-end', touch.ex, touch.ey);
    check('⑦-c 真实触摸松手：phase=sprint 且播 sprint', S.flow['phase'] === 'sprint' && S.skel._current === 'sprint',
        `phase=${S.flow['phase']} clip=${S.skel._current}`);
    let frames = 0;
    while (S.flow['phase'] === 'sprint' && frames < 400) {
        runFrames(S, 1, 1 / 60);
        frames++;
    }
    check('⑦-d 冲刺在 400 帧内结束', S.flow['phase'] !== 'sprint', `phase=${S.flow['phase']} frames=${frames}`);
    check('⑦-e 冲刺中有落地（landing 播过）', countCalls(S.skel, 'crossFade', 'landing') >= 1);
    check('⑦-f 冲刺结束时 clip 回到 idle 或 respawn_sheepish（不再循环 sprint）',
        S.skel._current === 'idle' || S.skel._current === 'respawn_sheepish', `clip=${S.skel._current}`);
    check('⑦-g 同一输入：模型版落点与白球版完全一致（物理未动）',
        approx(S.flow['pos'].x, ballPos.x, 1e-9) && approx(S.flow['pos'].y, ballPos.y, 1e-9),
        `模型=(${S.flow['pos'].x.toFixed(2)},${S.flow['pos'].y.toFixed(2)}) 白球=(${ballPos.x.toFixed(2)},${ballPos.y.toFixed(2)})`);
    check('⑦-h 同一输入：模型版结算 phase 与白球版一致', S.flow['phase'] === ballPhase,
        `模型=${S.flow['phase']} 白球=${ballPhase}`);
}

console.log(`\nsweep-v2-sheep: ${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
