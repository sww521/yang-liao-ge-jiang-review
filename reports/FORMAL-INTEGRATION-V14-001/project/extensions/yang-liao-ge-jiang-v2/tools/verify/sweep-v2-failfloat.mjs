// 失败飘字反馈 A1 的测试（P1 步骤 4 阶段 5，第二十提交计划 §8.1）。
// 跑法：node tools/verify/sweep-v2-failfloat.mjs（脚本开头先 tsc 编译，读 tools/verify/dist）。
// 做法：复用 sweep-v2-flow.mjs 的 harness 写法（自包含：buildScene + 记录桩 fx +
// findTouch + doLaunch + runFrames/runUntil + 独立 stepper 参照 refDrive），
// fx 桩在 flow 测试的 6 个方法之外加 1 个 failFloat（同名记录方法，否则
// GameFlow 调 this.fx?.failFloat(...) 会因方法不存在而抛错；可选链只守 this.fx
// 为空，不守方法缺失）。桩记录每次调用时的 phase 与 pos 快照，供第 ⑧ 组断言
// “重生完成后才飘字”——飘字调用时 phase 已是 'plan'、pos 已是重生坐标。
//
// 发射参数表（全部用独立 stepper（refDrive）预言 + findTouch 反推实际算出，
// 探针脚本在 /tmp/probe*-failfloat.mjs，不在仓库内；数值不是编造的，
// 每组测试内先用 refDrive 断言预言成立，再经真实触摸驱动核对）：
//   ① L1 (0°, 0.10) 停稳（too-weak）；L2 (30°, 0.94) 激活 A+B 后掉沟 → 重生 B (2340,60)
//      （沿用 sweep-v2-flow.mjs 第 ④ 组已验证的构造）
//   ② (180°, 0.50) 从出生点向左掉沟，无检查点 → 重生出生点 (120,60)
//      （沿用第 ④ 组对照与第 ⑱ 组 B 已验证的构造）
//   ③ (45°, 0.70) 从出生点触发 S1、收星星，超时 → 重生 A (1260,60)
//      （沿用第 ③ 组已验证的构造：L1 超时后重生回检查点 A）
//   ④ (64°, 0.50) 从出生点近乎垂直发射、原地弹跳满 6 秒，超时、无检查点 → 重生出生点
//      （探针扫网格 281 命中；紧邻域 ±0.02°/±0.0005 内 15/15 全命中）
//   ⑤ (0°, 0.10) 从出生点弱发射平地滑行停稳（too-weak），与第 ① 组 L1 同款
//   ⑥ 赢法：沿用第 ⑦ 组三段链（⑦ L1/L2/L3），再从 C (3050,160) 平射 (1°, 0.20)
//      触发 S3 上旗丘、过旗 → 赢，3 星（探针密扫 1409 命中，簇中心密度 15/45，
//      紧邻域 15/15；V2 无 plate 机关，plate-missed 在本关不可达，见第 ⑥ 组注释）
//   ⑦ L1 (57°, 0.80) 从出生点激活 A、不激活 B，掉沟 → 重生 A (1260,60)
//      （探针密扫 17 命中，簇中心 (57,0.80) 紧邻域 15/15；308 步）
//      L2 (30°, 0.70) 从 A 激活 B、不激活 C，掉沟 → 重生 B (2340,60)
//      （探针密扫 546 命中，簇中心 (30,0.70) 紧邻域 15/15；238 步）
//      L3 (0°, 0.22) 从 B 触发 S2、落在浮岛 D (3080.2,160) 激活 C，掉沟 → 重生 C (3050,160)
//      （探针密扫 129 命中，(0,0.22) 紧邻域 15/15；187 步；D 落点与 checkpoint:2 同步）
//   ⑧ 复用第 ① 组构造（(0,0.10) + (30,0.94)），验时序与去重
//   ⑨ 直接驱动真实 EffectsView（mock Node + Label 桩），验 5 种文案映射
//
// mock 局限（与 flow 测试相同，不谎称已验）：
//   - mock 屏幕 720×1280（竖屏），触摸换算按 mock 屏幕尺寸算；
//   - mock 不跑引擎的组件 update 循环，每帧须手动调 rig.update(dt) 模拟引擎；
//   - mock 的 input._handlers 是全局单例，每建一个新场景都会重注册触摸回调，
//     故每项用全新场景时只驱动最新场景的 flow，旧场景不再碰；
//   - TS 的 private 在编译后 JS 里是运行时可见字段，测试经 bootstrap['flow']、
//     flow['pos'] 等读内部状态，仅限测试用。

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

// ---- 搭一个最小“编辑器场景”（与 sweep-v2-flow.mjs 同一搭法） ----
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
    // 记录桩 fx：替换 flow 的 fx，记录每次调用时的 getLevelTime() 与 phase/pos 快照。
    // 只记录，不播真实特效（避免 mock 里 tween/setTimeout 的干扰）。
    const fxCalls = [];
    flow['fx'] = {
        playEffect(e) { fxCalls.push({ method: 'playEffect', kind: e.kind, x: e.x, y: e.y, at: flow.getLevelTime() }); },
        dust(x, y, intensity) { fxCalls.push({ method: 'dust', x, y, intensity, at: flow.getLevelTime() }); },
        stars(x, y, intensity) { fxCalls.push({ method: 'stars', x, y, intensity, at: flow.getLevelTime() }); },
        spring(x, y) { fxCalls.push({ method: 'spring', x, y, at: flow.getLevelTime() }); },
        checkpoint(x, y) { fxCalls.push({ method: 'checkpoint', x, y, at: flow.getLevelTime(), phase: flow['phase'], pos: { ...flow['pos'] } }); },
        starCollected(x, y) { fxCalls.push({ method: 'starCollected', x, y, at: flow.getLevelTime() }); },
        failFloat(reason, toCheckpoint, x, y) { fxCalls.push({ method: 'failFloat', reason, toCheckpoint, x, y, at: flow.getLevelTime(), phase: flow['phase'], pos: { ...flow['pos'] } }); },
    };
    const S = {
        bootstrap, flow, rig, gameNode, sheepNode, levelRoot, mainCamera, hudRoot,
        levelLabel, teachingLabel, chargeBar, chargeLabel, woolLabel, resultLabel, retryBtn, pauseBtn,
        levelView: levelRoot.getComponent(LevelView), fxCalls, wall: 0,
    };
    return S;
}

// ---- 帧驱动 ----
function runFrames(S, n, dt) {
    for (let i = 0; i < n; i++) {
        S.bootstrap.update(dt);
        S.rig.update(dt);
        S.wall += dt;
    }
}
function runUntil(S, cond, maxFrames, dt) {
    for (let i = 0; i < maxFrames; i++) {
        if (cond()) return i;
        S.bootstrap.update(dt);
        S.rig.update(dt);
        S.wall += dt;
    }
    return maxFrames;
}

// ---- 触摸反推（与 sweep-v2-flow.mjs 同款） ----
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
const hasCp = (ref, i) => ref.outs.some((o) => o.events.includes(`checkpoint:${i}`));
// 取自某下标起新增的 failFloat 调用（每发按增量断言，不用全场总数）。
const ffDelta = (S, before) => S.fxCalls.slice(before).filter((c) => c.method === 'failFloat');
const retryHidden = (S) => S.retryBtn.active === false;

console.log('== ① fell → 检查点（激活 B 后掉沟，重生 B） ==');
{
    const S = buildScene();
    const L1 = doLaunch(S, 0, 0.10, '① L1');
    const ref1 = refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    check('① L1 以 too-weak 停稳', ref1.last.result.reason === 'too-weak');
    check('① L1 飘字为 fail-weak（停稳位置）', (() => {
        const d = ffDelta(S, 0);
        return d.length === 1 && d[0].reason === 'too-weak' && approx(d[0].x, ref1.last.pos.x, 1e-6) && approx(d[0].y, ref1.last.pos.y, 1e-6);
    })(), `ff=${JSON.stringify(ffDelta(S, 0))} stop=(${ref1.last.pos.x.toFixed(1)},${ref1.last.pos.y.toFixed(1)})`);
    const before = S.fxCalls.length;
    const L2 = doLaunch(S, 30, 0.94, '① L2');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    check('① L2 独立 stepper 预言激活检查点 B', hasCp(ref2, 1));
    check('① L2 以 fell 结束', ref2.last.result.reason === 'fell', `reason=${ref2.last.result.reason}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('① 坠落后重生回 B (2340,60)', approx(S.flow['pos'].x, 2340, 1e-6) && approx(S.flow['pos'].y, 60, 1e-6),
        `pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)})`);
    check('① lastCheckpointIndex 为 1', S.flow['lastCheckpointIndex'] === 1, `idx=${S.flow['lastCheckpointIndex']}`);
    check('① L2 只多 1 次 failFloat（fell/检查点/(2340,60)）', (() => {
        const d = ffDelta(S, before);
        return d.length === 1 && d[0].reason === 'fell' && d[0].toCheckpoint === true && d[0].x === 2340 && d[0].y === 60;
    })(), `delta=${JSON.stringify(ffDelta(S, before))}`);
    check('① 重生后 phase=plan，可立即再拉', S.flow['phase'] === 'plan', `phase=${S.flow['phase']}`);
    check('① 失败不显示「再试」按钮', retryHidden(S), `retryBtn.active=${S.retryBtn.active}`);
}

console.log('== ② fell → 出生点（未激活检查点时向左掉沟） ==');
{
    const S = buildScene();
    const before = S.fxCalls.length;
    const L = doLaunch(S, 180, 0.50, '②');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('② 独立 stepper 预言以 fell 结束且未激活检查点', ref.last.result.reason === 'fell' && ![0, 1, 2].some((i) => hasCp(ref, i)),
        `reason=${ref.last.result.reason}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    check('② 重生回出生点 (120,60)', approx(S.flow['pos'].x, 120, 1e-6) && approx(S.flow['pos'].y, 60, 1e-6),
        `pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)})`);
    check('② lastCheckpointIndex 仍为 -1', S.flow['lastCheckpointIndex'] === -1, `idx=${S.flow['lastCheckpointIndex']}`);
    check('② 只多 1 次 failFloat（fell/出生点/(120,60)）', (() => {
        const d = ffDelta(S, before);
        return d.length === 1 && d[0].reason === 'fell' && d[0].toCheckpoint === false && d[0].x === 120 && d[0].y === 60;
    })(), `delta=${JSON.stringify(ffDelta(S, before))}`);
    check('② 失败不显示「再试」按钮', retryHidden(S), `retryBtn.active=${S.retryBtn.active}`);
}

console.log('== ③ timeout → 检查点（触发 S1 后超时，重生 A） ==');
{
    const S = buildScene();
    const before = S.fxCalls.length;
    const L = doLaunch(S, 45, 0.70, '③');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('③ 独立 stepper 预言激活检查点 A 且以 timeout 结束', hasCp(ref, 0) && ref.last.result.reason === 'timeout',
        `reason=${ref.last.result.reason} steps=${ref.steps}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('③ 超时后重生回检查点 A (1260,60)', approx(S.flow['pos'].x, 1260, 1e-6) && approx(S.flow['pos'].y, 60, 1e-6),
        `pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)})`);
    check('③ lastCheckpointIndex 为 0', S.flow['lastCheckpointIndex'] === 0, `idx=${S.flow['lastCheckpointIndex']}`);
    check('③ 只多 1 次 failFloat（timeout/检查点/(1260,60)）', (() => {
        const d = ffDelta(S, before);
        return d.length === 1 && d[0].reason === 'timeout' && d[0].toCheckpoint === true && d[0].x === 1260 && d[0].y === 60;
    })(), `delta=${JSON.stringify(ffDelta(S, before))}`);
    check('③ 超时后发射次数不重置（仍为 1 次）', S.flow['launches'] === 1, `launches=${S.flow['launches']}`);
    check('③ 失败不显示「再试」按钮', retryHidden(S), `retryBtn.active=${S.retryBtn.active}`);
}

console.log('== ④ timeout → 出生点（原地弹跳满 6 秒，无检查点） ==');
{
    const S = buildScene();
    const before = S.fxCalls.length;
    const L = doLaunch(S, 64, 0.50, '④');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('④ 独立 stepper 预言以 timeout 结束且未激活检查点', ref.last.result.reason === 'timeout' && ![0, 1, 2].some((i) => hasCp(ref, i)),
        `reason=${ref.last.result.reason} steps=${ref.steps}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('④ 超时后重生回出生点 (120,60)', approx(S.flow['pos'].x, 120, 1e-6) && approx(S.flow['pos'].y, 60, 1e-6),
        `pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)})`);
    check('④ lastCheckpointIndex 仍为 -1', S.flow['lastCheckpointIndex'] === -1, `idx=${S.flow['lastCheckpointIndex']}`);
    check('④ 只多 1 次 failFloat（timeout/出生点/(120,60)）', (() => {
        const d = ffDelta(S, before);
        return d.length === 1 && d[0].reason === 'timeout' && d[0].toCheckpoint === false && d[0].x === 120 && d[0].y === 60;
    })(), `delta=${JSON.stringify(ffDelta(S, before))}`);
    check('④ 失败不显示「再试」按钮', retryHidden(S), `retryBtn.active=${S.retryBtn.active}`);
}

console.log('== ⑤ too-weak（弱发射平地滑行停稳，原地再拉） ==');
{
    const S = buildScene();
    const before = S.fxCalls.length;
    const L = doLaunch(S, 0, 0.10, '⑤');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('⑤ 独立 stepper 预言以 too-weak 停稳', ref.last.result.reason === 'too-weak', `reason=${ref.last.result.reason}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    check('⑤ 羊留在停稳位置（与独立 stepper 一致）', approx(S.flow['pos'].x, ref.last.pos.x, 1e-6) && approx(S.flow['pos'].y, ref.last.pos.y, 1e-6),
        `flow=(${S.flow['pos'].x.toFixed(2)},${S.flow['pos'].y.toFixed(2)}) ref=(${ref.last.pos.x.toFixed(2)},${ref.last.pos.y.toFixed(2)})`);
    check('⑤ 只多 1 次 failFloat（too-weak，锚在停稳位置）', (() => {
        const d = ffDelta(S, before);
        return d.length === 1 && d[0].reason === 'too-weak' && approx(d[0].x, ref.last.pos.x, 1e-6) && approx(d[0].y, ref.last.pos.y, 1e-6);
    })(), `delta=${JSON.stringify(ffDelta(S, before))} stop=(${ref.last.pos.x.toFixed(2)},${ref.last.pos.y.toFixed(2)})`);
    check('⑤ 停稳后 phase=plan，可立即再拉', S.flow['phase'] === 'plan', `phase=${S.flow['phase']}`);
    check('⑤ 结果文案仍为空（clearResult 未被破坏）', S.resultLabel.getComponent(cc.Label).string === '', `result=${S.resultLabel.getComponent(cc.Label).string}`);
    check('⑤ 失败不显示「再试」按钮', retryHidden(S), `retryBtn.active=${S.retryBtn.active}`);
}

console.log('== ⑥ 胜利与 plate-missed 不受影响（沿用第 ⑦ 组三段链，再从 C 赢） ==');
{
    // 注：V2 没有 plate 机关（mechanisms 里无 kind === 'plate'），plateOk() 恒真，
    // 故 plate-missed 在本关不可达；本组只验“赢”不受影响，plate-missed 的
    // resolve(false) → showLose 路径本次一字未动，不另立构造。
    const S = buildScene();
    const L1 = doLaunch(S, 57, 0.80, '⑥ L1');
    refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('⑥ L1 掉沟后重生回 A (1260,60)', approx(S.flow['pos'].x, 1260, 1e-6) && approx(S.flow['pos'].y, 60, 1e-6));
    const L2 = doLaunch(S, 30, 0.70, '⑥ L2');
    refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('⑥ L2 掉沟后重生回 B (2340,60)', approx(S.flow['pos'].x, 2340, 1e-6) && approx(S.flow['pos'].y, 60, 1e-6));
    const L3 = doLaunch(S, 0, 0.22, '⑥ L3');
    refDrive(L3.startPos, L3.dir, L3.power, L3.sets, L3.t0, L3.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('⑥ L3 掉沟后重生回 C (3050,160)', approx(S.flow['pos'].x, 3050, 1e-6) && approx(S.flow['pos'].y, 160, 1e-6));
    const before = S.fxCalls.length;
    const L4 = doLaunch(S, 1, 0.20, '⑥ L4 赢');
    const ref4 = refDrive(L4.startPos, L4.dir, L4.power, L4.sets, L4.t0, L4.launches);
    check('⑥ L4 独立 stepper 预言赢', ref4.last.result.kind === 'win', `result=${JSON.stringify(ref4.last.result)}`);
    check('⑥ L4 赢得 3 星（共 4 发 ≤ par 9）', ref4.last.result.kind === 'win' && ref4.last.result.stars === 3, `stars=${ref4.last.result.stars}`);
    runUntil(S, () => S.flow['phase'] === 'resolve', 500, DT);
    check('⑥ 赢后 phase=resolve', S.flow['phase'] === 'resolve', `phase=${S.flow['phase']}`);
    check('⑥ 赢后结果文案为过关三星', S.resultLabel.getComponent(cc.Label).string === '过关啦！★★★', `result=${S.resultLabel.getComponent(cc.Label).string}`);
    check('⑥ 赢后显示「重试」按钮（showWin 逻辑未动）', S.retryBtn.active === true, `retryBtn.active=${S.retryBtn.active}`);
    check('⑥ 赢的那发不增加 failFloat 调用', ffDelta(S, before).length === 0, `delta=${JSON.stringify(ffDelta(S, before))}`);
}

console.log('== ⑦ A→B→C→D 检查点推进（核心） ==');
{
    const S = buildScene();
    // L1：出生 → 激活 A → 掉沟 → 回 A
    const before1 = S.fxCalls.length;
    const L1 = doLaunch(S, 57, 0.80, '⑦ L1');
    const ref1 = refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    check('⑦ L1 独立 stepper 预言激活 A、不激活 B，以 fell 结束', hasCp(ref1, 0) && !hasCp(ref1, 1) && ref1.last.result.reason === 'fell',
        `reason=${ref1.last.result.reason} steps=${ref1.steps}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('⑦ L1 失败后重生回 A (1260,60)', approx(S.flow['pos'].x, 1260, 1e-6) && approx(S.flow['pos'].y, 60, 1e-6),
        `pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)})`);
    check('⑦ L1 后 lastCheckpointIndex 为 0', S.flow['lastCheckpointIndex'] === 0, `idx=${S.flow['lastCheckpointIndex']}`);
    check('⑦ L1 只多 1 次 failFloat（fell/检查点/(1260,60)）', (() => {
        const d = ffDelta(S, before1);
        return d.length === 1 && d[0].reason === 'fell' && d[0].toCheckpoint === true && d[0].x === 1260 && d[0].y === 60;
    })(), `delta=${JSON.stringify(ffDelta(S, before1))}`);
    // L2：从 A 出发 → 激活 B → 掉沟 → 回 B
    const before2 = S.fxCalls.length;
    const L2 = doLaunch(S, 30, 0.70, '⑦ L2');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    check('⑦ L2 独立 stepper 预言激活 B、不激活 C，以 fell 结束', hasCp(ref2, 1) && !hasCp(ref2, 2) && ref2.last.result.reason === 'fell',
        `reason=${ref2.last.result.reason} steps=${ref2.steps}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('⑦ L2 失败后重生回 B (2340,60)，不是 A', approx(S.flow['pos'].x, 2340, 1e-6) && approx(S.flow['pos'].y, 60, 1e-6),
        `pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)})`);
    check('⑦ L2 后 lastCheckpointIndex 为 1', S.flow['lastCheckpointIndex'] === 1, `idx=${S.flow['lastCheckpointIndex']}`);
    check('⑦ L2 只多 1 次 failFloat（fell/检查点/(2340,60)）', (() => {
        const d = ffDelta(S, before2);
        return d.length === 1 && d[0].reason === 'fell' && d[0].toCheckpoint === true && d[0].x === 2340 && d[0].y === 60;
    })(), `delta=${JSON.stringify(ffDelta(S, before2))}`);
    // L3：从 B 出发 → 触发 S2、落在浮岛 D 上激活 C → 掉沟 → 回 C
    const before3 = S.fxCalls.length;
    const L3 = doLaunch(S, 0, 0.22, '⑦ L3');
    const ref3 = refDrive(L3.startPos, L3.dir, L3.power, L3.sets, L3.t0, L3.launches);
    const dLand = ref3.outs.find((o) => o.landImpact > 0 && Math.abs(o.pos.y - 160) < 1 && o.pos.x >= 2980 && o.pos.x <= 3120);
    const cp2Step = ref3.outs.findIndex((o) => o.events.includes('checkpoint:2'));
    check('⑦ L3 独立 stepper 预言触发 S2 弹簧', ref3.outs.some((o) => o.events.includes('spring:2370')));
    check('⑦ L3 独立 stepper 预言落在浮岛 D 上即激活 C（不停稳）', !!dLand && cp2Step >= 0 && cp2Step === ref3.outs.indexOf(dLand),
        `land=${dLand ? `(${dLand.pos.x.toFixed(1)},${dLand.pos.y.toFixed(1)})` : '无'} cp2Step=${cp2Step}`);
    check('⑦ L3 以 fell 结束', ref3.last.result.reason === 'fell', `reason=${ref3.last.result.reason} steps=${ref3.steps}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('⑦ L3 失败后重生回 C (3050,160)，不是 A/B/出生点', approx(S.flow['pos'].x, 3050, 1e-6) && approx(S.flow['pos'].y, 160, 1e-6),
        `pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)})`);
    check('⑦ L3 后 lastCheckpointIndex 为 2', S.flow['lastCheckpointIndex'] === 2, `idx=${S.flow['lastCheckpointIndex']}`);
    check('⑦ L3 只多 1 次 failFloat（fell/检查点/(3050,160)）', (() => {
        const d = ffDelta(S, before3);
        return d.length === 1 && d[0].reason === 'fell' && d[0].toCheckpoint === true && d[0].x === 3050 && d[0].y === 160;
    })(), `delta=${JSON.stringify(ffDelta(S, before3))}`);
    check('⑦ 三段失败均不显示「再试」按钮', retryHidden(S), `retryBtn.active=${S.retryBtn.active}`);
}

console.log('== ⑧ 时序与去重（复用第 ① 组构造） ==');
{
    const S = buildScene();
    const L1 = doLaunch(S, 0, 0.10, '⑧ L1');
    refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    const before = S.fxCalls.length;
    const L2 = doLaunch(S, 30, 0.94, '⑧ L2');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    check('⑧ L2 独立 stepper 预言激活 B 且以 fell 结束', hasCp(ref2, 1) && ref2.last.result.reason === 'fell');
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    const ff = ffDelta(S, before).filter((c) => c.reason === 'fell');
    check('⑧ 掉沟飘字恰 1 次', ff.length === 1, `ff=${JSON.stringify(ff)}`);
    // 时序：飘字调用时 phase 已是 'plan'（respawnAfterFall 内 phase 回 plan 在 failFloat 之前），
    // 且记录的 pos 快照等于重生后位置（不是坠落点）。
    check('⑧ 飘字调用时 phase 已是 plan（重生完成后才飘字）', ff.length === 1 && ff[0].phase === 'plan', `phase=${ff[0]?.phase}`);
    check('⑧ 飘字锚点等于重生后位置 (2340,60)，不是坠落点', ff.length === 1 && ff[0].pos.x === 2340 && ff[0].pos.y === 60,
        `pos=${JSON.stringify(ff[0]?.pos)}`);
    // 去重（方案 a）：重生路径上不再调 fx.checkpoint——全场所有 checkpoint 方法调用
    // 都发生在 sprint 阶段（检查点激活时），phase 为 plan 的 checkpoint 调用为 0 次。
    const cpInPlan = S.fxCalls.filter((c) => c.method === 'checkpoint' && c.phase === 'plan').length;
    check('⑧ 重生路径上 checkpoint 方法调用次数为 0（方案 a：已替换）', cpInPlan === 0, `cpInPlan=${cpInPlan}`);
    // 对照：激活飘字仍在——L2 经过 A、B 时各有 1 次 checkpoint 调用（phase=sprint）。
    const cpInSprint = S.fxCalls.filter((c) => c.method === 'checkpoint' && c.phase === 'sprint').length;
    check('⑧ 检查点激活飘字保留（sprint 阶段 checkpoint 调用为 2 次：A 与 B）', cpInSprint === 2, `cpInSprint=${cpInSprint}`);
}

console.log('== ⑨ 文案映射（直接驱动真实 EffectsView） ==');
{
    // failFloat 的 (reason, toCheckpoint) → kind 映射与 EFFECT_TEXT 文案逐字核对。
    // 走真实 spawnText（mock Node + Label 桩）：读新建子节点 fx-<kind> 的 Label.string，
    // 同时核对字号（intensity 0.9 → 28+0.9*28 ≈ 53，与 checkpoint() 同级）。
    const cases = [
        ['fell', true, 'fail-fell-checkpoint', '掉沟了，回到检查点！'],
        ['fell', false, 'fail-fell-start', '掉沟了，回到出生点！'],
        ['timeout', true, 'fail-timeout-checkpoint', '超时了，回到检查点！'],
        ['timeout', false, 'fail-timeout-start', '超时了，回到出生点！'],
        ['too-weak', false, 'fail-weak', '力度不够，再试一次！'],
        ['too-weak', true, 'fail-weak', '力度不够，再试一次！'], // toCheckpoint 对 too-weak 无意义，应被忽略
    ];
    for (const [reason, toCp, kind, text] of cases) {
        const fxNode = new cc.Node('Game');
        const fx = fxNode.addComponent(EffectsView);
        fx.failFloat(reason, toCp, 100, 200);
        const child = fxNode.getChildByName(`fx-${kind}`);
        const label = child && child.getComponent(cc.Label);
        check(`⑨ failFloat(${reason}, ${toCp}) → ${kind}「${text}」`, !!label && label.string === text,
            `label=${label ? label.string : '无节点'}`);
        check(`⑨ ${kind} 字号为 53（intensity 0.9）`, !!label && label.fontSize === 53, `fontSize=${label ? label.fontSize : '无'}`);
        check(`⑨ ${kind} 只建 1 个飘字节点`, fxNode._children.length === 1, `children=${fxNode._children.length}`);
    }
}

console.log(`\nsweep-v2-failfloat: ${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
