// RenderRoot2D 修复方案 B 的测试（P1 步骤 4 阶段 5，实施计划 v3 §7.1）。
// 跑法：node tools/verify/sweep-v2-fxroot.mjs（脚本开头先 tsc 编译，读 tools/verify/dist）。
// 做法：复用 sweep-v2-failfloat.mjs 的端到端驱动方式（fireTouch 真实触摸 →
// computeReleaseInput → SprintStepper → FixedStepRunner → handleStepOutcome →
// failFloat → 真实 EffectsView.spawnText），不直接调 handleStepOutcome 造结果。
// 与 failfloat 不同：本文件不把 flow['fx'] 换成记录桩，保留真实 EffectsView，
// 因为要验证 spawnText 真正创建的 fx 节点的组件、Layer 与父子关系。
//
// 四组（计划 §7.1）：
//   ① RenderRoot2D 归属：Game 挂 mock RenderRoot2D，轻拖触发 too-weak，
//      断言 fx-fail-weak 节点的祖先链含 RenderRoot2D、parent 是 Game。
//   ② UITransform 守卫添加（用 §7.2 的 cc.Node.autoUITransform 开关）：
//      ②a 开关 OFF（初始无 UITransform），断言 spawnText 添加了 UITransform；
//      ②b 同 ②a，断言 UITransform 添加顺序早于 Label；
//      ②c 开关 ON（默认，初始已有 UITransform），断言守卫跳过、不重复添加。
//      开关只在冲刺期间关（场景在开关 ON 时搭好，HUD 节点不受影响）；
//      每组结束后立即恢复为 true（try/finally + 文件末尾显式恢复）。
//   ③ Layer：fx-fail-weak 节点的 layer 为 DEFAULT（1 << 30）。
//   ④ 3D 不受影响：场景根节点下 Game、Sheep、LevelRoot 为兄弟节点（真实结构）；
//      Sheep 下挂 mock 球体（带 MeshRenderer），LevelRoot 下挂 mock 地形（带 MeshRenderer）；
//      给 Game 挂 mock RenderRoot2D，触发一次 too-weak，断言三者未变。
//
// 两处按实测做的如实处理（不是偏离计划，是计划字面无法直接执行的两点）：
//   (1) 第 ④ 组“position 全部未变”：Sheep 节点的位置在冲刺中由 syncSheepNode
//       移动（正常玩法行为，与 RenderRoot2D 无关；探针实测轻拖后羊节点从
//       (120,60) 移到停稳点 (446.5,60)）。因此 position 的全量比较放在
//       “加 RenderRoot2D 之后、发射之前”（此刻羊还没动，最能证明加组件本身
//       不碰兄弟节点）；发射后再比较时，Sheep 只比 angle/scale/layer/子节点/
//       MeshRenderer，position 排除并注明原因；LevelRoot 全程比全部字段。
//   (2) 第 ④ 组“Game 下新增的唯一子节点是 fx-fail-weak”：探针实测轻拖
//       (0°, 0.10) 会触发两个特效——crate-push 的 fx-dust 与 too-weak 的
//       fx-fail-weak（spawnText 每个特效建一个节点）。因此断言为：Game 下新增
//       的子节点全部是 fx-* 节点，且 fx-fail-weak 在其中；没有非 fx 节点被加到
//       Game 下，Sheep/LevelRoot 下没有新增子节点。
//
// 能证明什么、不能证明什么（计划 §7.3）：本文件只证明代码把飘字挂在了带
// RenderRoot2D 的子树下、给 fx 节点加了 UITransform、Layer 正确、未碰 3D
// 节点；不能证明真实场景的 Game 节点上确实有 RenderRoot2D（那是场景事实，
// 须第二阶段的编辑器操作 + §8 的 Creator 验收），不能证明飘字在屏幕上真的
// 看得见（须 §8 的录屏逐帧证明）。不得把本文件通过说成“飘字已显示”。
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import Module from 'node:module';

execSync('npx tsc -p tools/typecheck/tsconfig.json', { stdio: 'ignore' });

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
const { LevelView } = require('./dist/scripts/components/LevelView.js');
const { HudView } = require('./dist/scripts/components/HudView.js');
const { CameraRig } = require('./dist/scripts/components/CameraRig.js');
const { EffectsView } = require('./dist/scripts/components/EffectsView.js');
const { FIRST_LEVEL_V2 } = require('./dist/scripts/core/first-level.js');
const { SprintStepper } = require('./dist/scripts/core/sprint-stepper.js');
const { floaterX, groundBelow, floaterCarryDx } = require('./dist/scripts/core/level-ground.js');
const { computeReleaseInput } = require('./dist/scripts/core/game-state.js');

const V2 = FIRST_LEVEL_V2;
const DT = 1 / 60;

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
    if (cond) { pass++; console.log(`  PASS ${name}`); }
    else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}
const approx = (a, b, tol) => Math.abs(a - b) <= tol;

function fireTouch(type, x, y) {
    const h = cc.input._handlers[type];
    if (!h) throw new Error(`没有 ${type} 的订阅`);
    h.cb.call(h.target, new cc.EventTouch({ x, y }));
}

// ---- 搭一个最小“编辑器场景”（与 sweep-v2-failfloat.mjs 同一搭法，
//      但保留真实 EffectsView，且显式建场景根节点，Game/Sheep/LevelRoot
//      为兄弟节点——与真实场景结构一致；RenderRoot2D 由各组自行添加，
//      以便第 ④ 组在添加前后做快照对照） ----
function buildScene() {
    const sceneRoot = new cc.Node('level1-first-stubborn');
    const gameNode = new cc.Node('Game'); gameNode.parent = sceneRoot;
    const sheepNode = new cc.Node('Sheep'); sheepNode.parent = sceneRoot;
    const levelRoot = new cc.Node('LevelRoot'); levelRoot.parent = sceneRoot;
    const mainCamera = new cc.Node('MainCamera'); mainCamera.parent = sceneRoot;
    mainCamera.addComponent(cc.Camera);
    const canvas = new cc.Node('Canvas'); canvas.parent = sceneRoot;
    const hudRoot = new cc.Node('HUD');
    hudRoot.parent = canvas;
    const labelNode = (name) => { const n = new cc.Node(name); n.addComponent(cc.Label); n.parent = hudRoot; return n; };
    const barNode = (name) => { const n = new cc.Node(name); n.addComponent(cc.ProgressBar); n.parent = hudRoot; return n; };
    const buttonNode = (name) => { const n = new cc.Node(name); n.addComponent(cc.Button); n.parent = hudRoot; return n; };
    const levelLabel = labelNode('LevelLabel');
    const teachingLabel = labelNode('TeachingLabel');
    const chargeBar = barNode('ChargeBar');
    const chargeLabel = labelNode('ChargeLabel');
    const woolLabel = labelNode('WoolLabel');
    const resultLabel = labelNode('ResultLabel');
    const retryBtn = buttonNode('RetryButton');
    const pauseBtn = buttonNode('PauseButton');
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
    const S = {
        bootstrap, flow, rig, sceneRoot, gameNode, sheepNode, levelRoot, mainCamera, hudRoot,
        levelLabel, teachingLabel, chargeBar, chargeLabel, woolLabel, resultLabel, retryBtn, pauseBtn,
        levelView: levelRoot.getComponent(LevelView),
        fx: gameNode.getComponent(EffectsView),
    };
    return S;
}

// ---- 帧驱动 ----
function runFrames(S, n, dt) {
    for (let i = 0; i < n; i++) {
        S.bootstrap.update(dt);
        S.rig.update(dt);
    }
}
function runUntil(S, cond, maxFrames, dt) {
    for (let i = 0; i < maxFrames; i++) {
        if (cond()) return i;
        S.bootstrap.update(dt);
        S.rig.update(dt);
    }
    return maxFrames;
}

// ---- 触摸反推（与 sweep-v2-failfloat.mjs 同款） ----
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
    const r = computeReleaseInput(sx, sy, ex, ey, flow['currentCameraX'](), flow['screenSize'], flow['maxPull'], flow['currentCameraParams']());
    return { sx, sy, ex, ey, dir: r.launch.dir, power: r.feedback.power, err: bestErr };
}

function snapshotSets(flow) {
    return {
        brokenCrates: new Set(flow['brokenCrates']),
        pushedCrates: new Set(flow['pushedCrates']),
        sharedSprings: new Set(flow['sharedSprings']),
        usedShearing: new Set(flow['usedShearing']),
        pressedPlates: new Set(flow['pressedPlates']),
        starCollected: flow['starCollected'],
    };
}
function doLaunch(S, dirDeg, power, label) {
    const flow = S.flow;
    const t0 = flow.getLevelTime();
    const startPos = { ...flow['pos'] };
    const sets = snapshotSets(flow);
    const touch = findTouch(flow, dirDeg, power);
    fireTouch('touch-start', touch.sx, touch.sy);
    fireTouch('touch-move', touch.ex, touch.ey);
    fireTouch('touch-end', touch.ex, touch.ey);
    const launched = flow['phase'] === 'sprint';
    check(`${label}：触摸发射成功（phase=sprint）`, launched, `phase=${flow['phase']} wantDir=${dirDeg}° wantPower=${power} gotDir=(${touch.dir.x.toFixed(3)},${touch.dir.y.toFixed(3)}) gotPower=${touch.power.toFixed(4)} err=${touch.err.toFixed(4)}`);
    const wantTh = (dirDeg * Math.PI) / 180;
    const angErr = Math.acos(Math.max(-1, Math.min(1, touch.dir.x * Math.cos(wantTh) + touch.dir.y * Math.sin(wantTh)))) * 180 / Math.PI;
    check(`${label}：触摸反推精度`, angErr < 0.1 && Math.abs(touch.power - power) < 0.002, `angErr=${angErr.toFixed(3)}° powErr=${(touch.power - power).toFixed(4)}`);
    return { dir: touch.dir, power: touch.power, t0, startPos, sets, launches: flow['launches'] };
}

// ---- 独立 stepper 参照 ----
function refDrive(startPos, dir, power, sets, t0, totalLaunches) {
    const stepper = new SprintStepper({
        level: V2, sheep: 'fluffy', wool: 'fluffy',
        dir, power, startPos: { ...startPos }, t0, totalLaunches,
        brokenCrates: sets.brokenCrates, pushedCrates: sets.pushedCrates,
        sharedSprings: sets.sharedSprings, usedShearing: sets.usedShearing,
        pressedPlates: sets.pressedPlates, starCollected: sets.starCollected,
    });
    const outs = [];
    for (let i = 0; i < 400; i++) {
        const out = stepper.step(DT);
        outs.push(out);
        if (out.done) break;
    }
    return { stepper, outs, steps: outs.length, last: outs[outs.length - 1] };
}

// ---- fx 节点辅助 ----
function fxNode(S) { return S.gameNode.getChildByName('fx-fail-weak'); }
function hasRenderRootAncestor(node) {
    let p = node;
    while (p) {
        if (p.getComponent(cc.RenderRoot2D)) return true;
        p = p.parent;
    }
    return false;
}
function snapshotNode(n) {
    return {
        pos: { x: n.position.x, y: n.position.y, z: n.position.z },
        angle: n.angle,
        scale: { x: n.scale.x, y: n.scale.y, z: n.scale.z },
        layer: n.layer,
        children: [...n.children],
        meshRenderers: n.children.map((c) => c.getComponent(cc.MeshRenderer)),
    };
}
function snapEq(a, b, opts = {}) {
    // opts.skipPos：跳过 position 比较（Sheep 节点在冲刺中由 syncSheepNode 移动，
    // 属正常玩法行为，见文件头注释 (1)；加 RenderRoot2D 前后的全量比较不跳过）。
    if (!opts.skipPos && (a.pos.x !== b.pos.x || a.pos.y !== b.pos.y || a.pos.z !== b.pos.z)) return false;
    if (a.angle !== b.angle) return false;
    if (a.scale.x !== b.scale.x || a.scale.y !== b.scale.y || a.scale.z !== b.scale.z) return false;
    if (a.layer !== b.layer) return false;
    if (a.children.length !== b.children.length) return false;
    for (let i = 0; i < a.children.length; i++) if (a.children[i] !== b.children[i]) return false;
    if (a.meshRenderers.length !== b.meshRenderers.length) return false;
    for (let i = 0; i < a.meshRenderers.length; i++) if (a.meshRenderers[i] !== b.meshRenderers[i]) return false;
    return true;
}

console.log('== ① RenderRoot2D 归属（轻拖 too-weak，真实 spawnText） ==');
{
    const S = buildScene();
    S.gameNode.addComponent(cc.RenderRoot2D);
    const L = doLaunch(S, 0, 0.10, '①');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('① 独立 stepper 预言以 too-weak 停稳', ref.last.result.reason === 'too-weak', `reason=${ref.last.result.reason}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    const fx = fxNode(S);
    check('① 停稳后创建了 fx-fail-weak 节点', !!fx, `children=${JSON.stringify(S.gameNode.children.map((c) => c.name))}`);
    check('① fx-fail-weak 的祖先链中存在带 RenderRoot2D 的节点', !!fx && hasRenderRootAncestor(fx));
    check('① fx-fail-weak 的 parent 是 Game（fxRoot 为 null）', !!fx && fx.parent === S.gameNode, `parent=${fx ? fx.parent.name : '无节点'}`);
}

console.log('== ②a UITransform 守卫添加：初始无 UITransform 时添加 ==');
{
    const S = buildScene();
    S.gameNode.addComponent(cc.RenderRoot2D);
    // 场景在开关 ON 时搭好（HUD 节点不受影响）；只在冲刺期间关开关，
    // 此时唯一新建的节点就是 spawnText 创建的 fx 节点。
    cc.Node.autoUITransform = false;
    let L, ref;
    try {
        L = doLaunch(S, 0, 0.10, '②a');
        ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
        check('②a 独立 stepper 预言以 too-weak 停稳', ref.last.result.reason === 'too-weak', `reason=${ref.last.result.reason}`);
        runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    } finally {
        cc.Node.autoUITransform = true;
    }
    const fx = fxNode(S);
    check('②a 初始无 UITransform 时，创建后 fx 节点有 UITransform', !!fx && !!fx.getComponent(cc.UITransform));
    check('②a 调用记录里有 addComponent(UITransform)（守卫式添加确实执行）', !!fx && fx._addComponentCalls.includes(cc.UITransform),
        `calls=${fx ? JSON.stringify(fx._addComponentCalls.map((c) => c.name)) : '无节点'}`);
}

console.log('== ②b UITransform 守卫添加：添加顺序早于 Label ==');
{
    const S = buildScene();
    S.gameNode.addComponent(cc.RenderRoot2D);
    cc.Node.autoUITransform = false;
    let L, ref;
    try {
        L = doLaunch(S, 0, 0.10, '②b');
        ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
        check('②b 独立 stepper 预言以 too-weak 停稳', ref.last.result.reason === 'too-weak', `reason=${ref.last.result.reason}`);
        runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    } finally {
        cc.Node.autoUITransform = true;
    }
    const fx = fxNode(S);
    check('②b 调用记录中 UITransform 添加早于 Label 添加', !!fx && fx._addComponentCalls.indexOf(cc.UITransform) >= 0
        && fx._addComponentCalls.indexOf(cc.UITransform) < fx._addComponentCalls.indexOf(cc.Label),
        `calls=${fx ? JSON.stringify(fx._addComponentCalls.map((c) => c.name)) : '无节点'}`);
}

console.log('== ②c UITransform 守卫添加：初始已有时不重复添加 ==');
{
    const S = buildScene();
    S.gameNode.addComponent(cc.RenderRoot2D);
    // 开关保持默认 ON：fx 节点由构造函数默认挂 UITransform。
    const L = doLaunch(S, 0, 0.10, '②c');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('②c 独立 stepper 预言以 too-weak 停稳', ref.last.result.reason === 'too-weak', `reason=${ref.last.result.reason}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    const fx = fxNode(S);
    check('②c 调用记录里没有 addComponent(UITransform)（守卫跳过）', !!fx && !fx._addComponentCalls.includes(cc.UITransform),
        `calls=${fx ? JSON.stringify(fx._addComponentCalls.map((c) => c.name)) : '无节点'}`);
    check('②c fx 节点仍有 UITransform（构造函数挂的那一个）', !!fx && !!fx.getComponent(cc.UITransform));
}

console.log('== ③ Layer（轻拖 too-weak，真实 spawnText） ==');
{
    const S = buildScene();
    S.gameNode.addComponent(cc.RenderRoot2D);
    const L = doLaunch(S, 0, 0.10, '③');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('③ 独立 stepper 预言以 too-weak 停稳', ref.last.result.reason === 'too-weak', `reason=${ref.last.result.reason}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    const fx = fxNode(S);
    check('③ 停稳后创建了 fx-fail-weak 节点', !!fx);
    check('③ fx-fail-weak 的 layer 为 DEFAULT（1 << 30 = 1073741824）', !!fx && fx.layer === (1 << 30), `layer=${fx ? fx.layer : '无节点'}`);
}

console.log('== ④ 3D 不受影响（Game/Sheep/LevelRoot 为兄弟节点） ==');
{
    const S = buildScene();
    check('④ 场景建好后 Sheep 与 LevelRoot 下已有 3D 子节点（快照非空）',
        S.sheepNode.children.length >= 1 && S.levelRoot.children.length >= 1,
        `sheep=${S.sheepNode.children.length} level=${S.levelRoot.children.length}`);
    const snapSheep = snapshotNode(S.sheepNode);
    const snapLevel = snapshotNode(S.levelRoot);
    const gameChildrenBefore = [...S.gameNode.children];
    // 给 Game 挂 RenderRoot2D（此刻羊还没动，全量比较最能证明加组件本身不碰兄弟节点）
    S.gameNode.addComponent(cc.RenderRoot2D);
    check('④ 加 RenderRoot2D 后 Sheep 的 position/angle/scale/layer/子节点/MeshRenderer 全未变',
        snapEq(snapSheep, snapshotNode(S.sheepNode)),
        `pos=(${S.sheepNode.position.x},${S.sheepNode.position.y})`);
    check('④ 加 RenderRoot2D 后 LevelRoot 的 position/angle/scale/layer/子节点/MeshRenderer 全未变',
        snapEq(snapLevel, snapshotNode(S.levelRoot)));
    const L = doLaunch(S, 0, 0.10, '④');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('④ 独立 stepper 预言以 too-weak 停稳', ref.last.result.reason === 'too-weak', `reason=${ref.last.result.reason}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    check('④ too-weak 后 LevelRoot 的 position/angle/scale/layer/子节点/MeshRenderer 全未变',
        snapEq(snapLevel, snapshotNode(S.levelRoot)));
    check('④ too-weak 后 Sheep 的 angle/scale/layer/子节点/MeshRenderer 未变（position 除外：羊节点由 syncSheepNode 跟随移动，属正常玩法，见文件头注释 (1)）',
        snapEq(snapSheep, snapshotNode(S.sheepNode), { skipPos: true }),
        `sheepPos=(${S.sheepNode.position.x.toFixed(1)},${S.sheepNode.position.y.toFixed(1)}) stop=(${ref.last.pos.x.toFixed(1)},${ref.last.pos.y.toFixed(1)})`);
    const newChildren = S.gameNode.children.slice(gameChildrenBefore.length);
    check('④ Game 下新增的子节点全部是 fx-* 节点，且 fx-fail-weak 在其中（无 3D/几何节点被加到 Game 下）',
        newChildren.length >= 1 && newChildren.every((c) => c.name.startsWith('fx-')) && !!S.gameNode.getChildByName('fx-fail-weak'),
        `newChildren=${JSON.stringify(newChildren.map((c) => c.name))}`);
    const fx = fxNode(S);
    check('④ fx-fail-weak 的 parent 是 Game，不是 Sheep/LevelRoot', !!fx && fx.parent === S.gameNode,
        `parent=${fx ? fx.parent.name : '无节点'}`);
}

// 开关恢复（②a/②b 已在 try/finally 里恢复；此处再显式恢复一次兜底）。
cc.Node.autoUITransform = true;

console.log(`\nsweep-v2-fxroot: ${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
