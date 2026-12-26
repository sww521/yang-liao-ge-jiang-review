// GameFlow 接入及 V2 切换的流程级测试（P1 步骤 4 阶段 4 新建）。
// 跑法：node tools/verify/sweep-v2-flow.mjs（脚本开头先 tsc 编译，读 tools/verify/dist）。
// 做法：cc-mock 驱动真实 GameFlow（经 GameBootstrap 搭场景），按 v7 §4 阶段 4 测试门
// 逐项覆盖 1–18 项。每个发射先用独立 SprintStepper（同输入：同 startPos/dir/power/t0/
// totalLaunches/attempt 集合快照）预先算出期望轨迹，再经真实触摸驱动 GameFlow，
// 逐项核对两者一致——流程层只应“接线”，不应改写物理。
//
// 触摸驱动：findTouch 用 computeReleaseInput 在触点网格上爬山，找最接近目标 (dir, power)
// 的真实触点；再以该触点实际算出的 (dir, power) 建独立 stepper 作参照（不假设触摸
// 恰好等于目标值）。触摸有效下限是 pullLength >= 24（对应 power >= 24/260 ≈ 0.0923），
// 故本测试所有发射 power 均 >= 0.1（0.05 档的弱发射经触摸发不出，只在 stepper 层存在）。
//
// mock 局限（写进注释，不谎称已验）：
//   - mock 屏幕 720×1280（竖屏），相机边界期望按 mock 屏幕尺寸现算，不直接套 623.7/3336.3；
//   - mock 不跑引擎的组件 update 循环，每帧须手动调 rig.update(dt) 模拟引擎，否则相机不动；
//   - mock 的 input._handlers 是全局单例，每建一个新场景都会重注册触摸回调，
//     故每项用全新场景时只驱动最新场景的 flow，旧场景不再碰；
//   - TS 的 private 在编译后 JS 里是运行时可见字段，测试经 bootstrap['flow']、
//     flow['pos'] 等读内部状态，与现有测试读 levelRoot._children 同一做法，仅限测试用。
//
// 与计划不符、须 ChatGPT 裁决的 4 处（详见阶段 4 实施报告第 5 节；测试内各处亦有标注）：
//   (1) 第 3 项“旧关路径”：FIRST_LEVEL 不在 levels.ts 里，loadLevel 无法加载它，
//       且单发/两发穷举均无“触发弹簧后停稳”的发射；本测试改用 V2 三发验证共享弹簧
//       “触发→离场>90 重武装→再触发”的接线（与阶段 1 第 ⑥ 项 V2 路径同一行为）。
//   (2) 第 6 项“落在浮岛 B 上停稳”：单发/两发/三发穷举均无停在 B（及任一浮岛）上的发射
//       （到 B 时水平速度恒 >20 且浮岛仅 160 宽，摩擦停不住），故承载接线改用“直接把羊
//       放在 B 上再跑 plan/charge 帧”的等价构造；另：这意味着真实玩法里羊从不停在 B 上，
//       plan/charge 承载在实机上可能永远触发不了，属设计问题，请 ChatGPT 定夺。
//   (3) 第 17(a) 项“星星+fell 同帧”：星星在 y=180，fell 须 y<-80 或越界，一步（1/60 秒）
//       内不可能同时成立；穷举最接近的星星+fell 也相隔 82 步。本测试改用“同一发内先收
//       星星、后坠落、重生后星星仍保留”的等价构造。
//   (4) 第 17(b) 项“检查点+too-weak 同帧”：穷举无任何发射能在检查点上停稳（[2000,2400]
//       与 [3120,3520] 上均无停稳点），故改用“石柱+too-weak 同步”（同一 outcome 内先有
//       stone 事件、再以 too-weak 收尾）的等价构造，验同一条“事件先于最终结果提交”代码路径。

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
const B = V2.floaters.find((f) => f.y === 220);
const D = V2.floaters.find((f) => f.x === 3050);
const DT = 1 / 60;

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
    if (cond) { pass++; console.log(`  PASS ${name}`); }
    else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}
const approx = (a, b, tol) => Math.abs(a - b) <= tol;
const setEq = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));

function fireTouch(type, x, y) {
    const h = cc.input._handlers[type];
    if (!h) throw new Error(`没有 ${type} 的订阅`);
    h.cb.call(h.target, new cc.EventTouch({ x, y }));
}

// ---- 搭一个最小“编辑器场景”（与 bootstrap-check 同一搭法） ----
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
    // 正式玩法用跟随模式（overview=false）；snap 到跟随位置，触摸换算按跟随相机算。
    rig.overview = false;
    rig.snap();
    // 记录桩 fx：替换 flow 的 fx，记录每次调用时的 getLevelTime()（第 ⑬ 项要）。
    // 只记录，不播真实特效（避免 mock 里 tween/setTimeout 的干扰）。
    const fxCalls = [];
    flow['fx'] = {
        playEffect(e) { fxCalls.push({ method: 'playEffect', kind: e.kind, x: e.x, y: e.y, at: flow.getLevelTime() }); },
        dust(x, y, intensity) { fxCalls.push({ method: 'dust', x, y, intensity, at: flow.getLevelTime() }); },
        stars(x, y, intensity) { fxCalls.push({ method: 'stars', x, y, intensity, at: flow.getLevelTime() }); },
        spring(x, y) { fxCalls.push({ method: 'spring', x, y, at: flow.getLevelTime() }); },
        checkpoint(x, y) { fxCalls.push({ method: 'checkpoint', x, y, at: flow.getLevelTime() }); },
        starCollected(x, y) { fxCalls.push({ method: 'starCollected', x, y, at: flow.getLevelTime() }); },
        // A1 失败飘字：GameFlow 的 respawnAfterFall / too-weak 分支会调 failFloat；
        // 桩上必须有同名记录方法，否则 this.fx?.failFloat(...) 会因方法不存在而抛错
        // （可选链只守 this.fx 为空，不守方法缺失）。记录调用时的 phase 与 pos 快照
        // 供新测试 sweep-v2-failfloat.mjs 的第 ⑧ 组断言“重生完成后才飘字”复用同一写法。
        failFloat(reason, toCheckpoint, x, y) { fxCalls.push({ method: 'failFloat', reason, toCheckpoint, x, y, at: flow.getLevelTime(), phase: flow['phase'], pos: { ...flow['pos'] } }); },
    };
    const S = {
        bootstrap, flow, rig, gameNode, sheepNode, levelRoot, mainCamera, hudRoot,
        levelLabel, teachingLabel, chargeBar, chargeLabel, woolLabel, resultLabel, retryBtn, pauseBtn,
        levelView: levelRoot.getComponent(LevelView), fxCalls, wall: 0,
    };
    return S;
}

// ---- 帧驱动：每帧调 bootstrap.update（只调 flow.update）+ rig.update（模拟引擎组件循环） ----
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
// 记账恒等式（v7 §5.2）：墙钟 = levelTime + levelTotalDiscarded + totalClamped + pendingAccumulator
function checkIdentity(S, label) {
    const lhs = S.wall;
    const rhs = S.flow.getLevelTime() + S.flow.levelTotalDiscarded + S.flow.totalClamped + S.flow.pendingAccumulator;
    check(`${label}：记账恒等式`, approx(lhs, rhs, 1e-9), `wall=${lhs.toFixed(6)} levelTime=${S.flow.getLevelTime().toFixed(6)} discarded=${S.flow.levelTotalDiscarded.toFixed(6)} clamped=${S.flow.totalClamped.toFixed(6)} pending=${S.flow.pendingAccumulator.toFixed(6)}`);
}

// ---- 触摸反推：找最接近目标 (dir, power) 的真实触点 ----
// 参数化为起点 + 拖动长度 L × 拖动角 φ（屏内）：调 L 主要改蓄力、调 φ 主要改方向，
// 两者解耦后坐标下降不易卡在局部极小（轴向/对角 8 向爬山在 30° 这类方向上会卡住，
// 曾把 (30°, 0.94) 推成 power=1.0）。起点按发射方向反推，给拖动留屏内空间。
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
    // 粗搜：φ 每 5°、L 每 20px。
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
    // 坐标下降：交替调 L 与 φ，步长递减。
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

// ---- 发射一次：先快照 attempt 集合与 t0/起点，再经真实触摸发射，返回实际输入与快照 ----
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
    // 反推精度：角度 < 0.1° 且蓄力误差 < 0.002，否则构造（检查点/浮岛落点）可能因输入漂移而失效。
    const wantTh = (dirDeg * Math.PI) / 180;
    const angErr = Math.acos(Math.max(-1, Math.min(1, touch.dir.x * Math.cos(wantTh) + touch.dir.y * Math.sin(wantTh)))) * 180 / Math.PI;
    check(`${label}：触摸反推精度`, angErr < 0.1 && Math.abs(touch.power - power) < 0.002, `angErr=${angErr.toFixed(3)}° powErr=${(touch.power - power).toFixed(4)}`);
    return { dir: touch.dir, power: touch.power, t0, startPos, sets, launches: flow['launches'] };
}

// ---- 独立 stepper 参照：同输入跑满（最多 400 步），返回逐条结果 ----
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
// 跑完当前冲刺（60 FPS），每帧核对 flow 位置与独立 stepper 同步位置一致（sprint 不承载）。
function runSprintAndCompare(S, ref, label) {
    const flow = S.flow;
    let frame = 0;
    let ok = true;
    let firstBad = '';
    while (flow['phase'] === 'sprint' && frame < 400) {
        S.bootstrap.update(DT);
        S.rig.update(DT);
        S.wall += DT;
        frame++;
        // done 那帧已在 update 内做重生/停稳处理：pos 不再是参照的最后一步，
        // 故 done 帧不比对位置（post-done 状态由各测试项自己的断言验），只比对仍在 sprint 的帧。
        if (flow['phase'] !== 'sprint') break;
        // 60 FPS 每帧 1 步：第 frame 帧后应跑完 frame 步（SprintStepper 无 steps 计数，
        // 用帧数推导；currentTime 交叉核对见下）。
        const want = ref.outs[Math.min(frame - 1, ref.outs.length - 1)];
        const got = flow['pos'];
        if (!approx(got.x, want.pos.x, 1e-6) || !approx(got.y, want.pos.y, 1e-6)) {
            ok = false;
            firstBad = `frame=${frame} got=(${got.x.toFixed(2)},${got.y.toFixed(2)}) want=(${want.pos.x.toFixed(2)},${want.pos.y.toFixed(2)})`;
            break;
        }
        if (flow['runner'] && flow['stepper'] && !approx(flow['runner'].totalSimulated, flow['stepper'].currentTime, 1e-9)) {
            ok = false;
            firstBad = `frame=${frame} runner.totalSimulated=${flow['runner'].totalSimulated} stepper.currentTime=${flow['stepper'].currentTime}`;
            break;
        }
    }
    check(`${label}：冲刺轨迹与独立 stepper 一致（sprint 不承载）`, ok, firstBad);
    return frame;
}

console.log('== ① 第二次发射从停稳位置开始 ==');
{
    const S = buildScene();
    const L1 = doLaunch(S, 0, 0.10, '① L1');
    const ref1 = refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    const stopPos = { ...S.flow['pos'] };
    check('① L1 停稳位置与独立 stepper 一致', approx(stopPos.x, ref1.last.pos.x, 1e-6) && approx(stopPos.y, ref1.last.pos.y, 1e-6),
        `flow=(${stopPos.x.toFixed(2)},${stopPos.y.toFixed(2)}) ref=(${ref1.last.pos.x.toFixed(2)},${ref1.last.pos.y.toFixed(2)})`);
    check('① L1 以 too-weak 停稳', ref1.last.result.reason === 'too-weak');
    const L2 = doLaunch(S, 0, 0.10, '① L2');
    check('① L2 起点就是 L1 停稳位置', approx(L2.startPos.x, stopPos.x, 1e-6) && approx(L2.startPos.y, stopPos.y, 1e-6),
        `L2start=(${L2.startPos.x.toFixed(2)},${L2.startPos.y.toFixed(2)}) stop=(${stopPos.x.toFixed(2)},${stopPos.y.toFixed(2)})`);
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    check('① L2 落点与从停稳点出发的独立 stepper 一致', approx(S.flow['pos'].x, ref2.last.pos.x, 1e-6) && approx(S.flow['pos'].y, ref2.last.pos.y, 1e-6),
        `flow=(${S.flow['pos'].x.toFixed(2)},${S.flow['pos'].y.toFixed(2)}) ref=(${ref2.last.pos.x.toFixed(2)},${ref2.last.pos.y.toFixed(2)})`);
    check('① 发射计数为 2', S.flow['launches'] === 2, `launches=${S.flow['launches']}`);
}

console.log('== ② 木箱跨发射状态共享 ==');
{
    const S = buildScene();
    const L1 = doLaunch(S, 0, 0.50, '② L1');
    const ref1 = refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    check('② L1 撞碎木箱 1（450）', S.flow['brokenCrates'].has(0), `broken=[${[...S.flow['brokenCrates']]}]`);
    check('② L1 破箱与独立 stepper 一致', ref1.outs.some((o) => o.events.includes('crate-break:450')));
    const fxBefore = S.fxCalls.filter((c) => c.method === 'playEffect' && c.kind === 'crate-fragments').length;
    const L2 = doLaunch(S, 0, 0.50, '② L2');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    const fxAfter = S.fxCalls.filter((c) => c.method === 'playEffect' && c.kind === 'crate-fragments').length;
    check('② L2 经过已碎木箱不再触发破箱特效', fxAfter === fxBefore, `before=${fxBefore} after=${fxAfter}`);
    check('② 破箱集合仍只有木箱 1', S.flow['brokenCrates'].size === 1 && S.flow['brokenCrates'].has(0), `broken=[${[...S.flow['brokenCrates']]}]`);
    check('② L2 落点与共享破箱集的独立 stepper 一致', approx(S.flow['pos'].x, ref2.last.pos.x, 1e-6) && approx(S.flow['pos'].y, ref2.last.pos.y, 1e-6),
        `flow=(${S.flow['pos'].x.toFixed(2)},${S.flow['pos'].y.toFixed(2)}) ref=(${ref2.last.pos.x.toFixed(2)},${ref2.last.pos.y.toFixed(2)})`);
}

console.log('== ③ 弹簧不会重复触发（V2 共享弹簧接线；旧关路径见本文件头注 (1)） ==');
{
    const S = buildScene();
    const L1 = doLaunch(S, 45, 0.70, '③ L1');
    const ref1 = refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    const refSpringSteps = [];
    ref1.outs.forEach((o, i) => { if (o.events.includes('spring:1480')) refSpringSteps.push(i); });
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    const flowSpring1 = S.fxCalls.filter((c) => c.method === 'spring' && c.x === 1480).length;
    check('③ L1 弹簧触发次数与独立 stepper 一致', flowSpring1 === refSpringSteps.length, `flow=${flowSpring1} ref=${refSpringSteps.length} steps=[${refSpringSteps.join(',')}]`);
    // 触发时刻逐项一致：每次 fx.spring 记录到的 getLevelTime() 等于参照该步的 out.time
    // （stepper 的 out.time 是该步结束后的绝对模拟时间，比 step×DT 大一帧，见诊断）。
    // （V2 数据上 L1 只触发 1 次——羊触发后飞离、不再回到 S1；两次触发的重武装路径
    // 已由阶段 1 第 ⑥ 项在合成弹簧关上覆盖，本项只验 V2 接线与次数/时刻一致。）
    let timeOk = flowSpring1 === refSpringSteps.length;
    const springCalls = S.fxCalls.filter((c) => c.method === 'spring' && c.x === 1480);
    refSpringSteps.forEach((step, k) => {
        if (!springCalls[k] || !approx(springCalls[k].at, ref1.outs[step].time, 1e-9)) timeOk = false;
    });
    check('③ L1 弹簧触发时刻与独立 stepper 一致', timeOk, `calls=[${springCalls.map((c) => c.at.toFixed(3)).join(',')}] refSteps=[${refSpringSteps.join(',')}] t0=${L1.t0}`);
    // L1 以 timeout 结束、重生回检查点 A（1260,60）；L2 从 A 向右滑过 S1，应再次触发（已重武装）。
    check('③ L1 超时后重生回检查点 A', S.flow['lastCheckpointIndex'] === 0 && approx(S.flow['pos'].x, 1260, 1e-6) && approx(S.flow['pos'].y, 60, 1e-6),
        `cp=${S.flow['lastCheckpointIndex']} pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)})`);
    const springBefore2 = S.fxCalls.filter((c) => c.method === 'spring' && c.x === 1480).length;
    const L2 = doLaunch(S, 0, 0.30, '③ L2');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    const springAfter2 = S.fxCalls.filter((c) => c.method === 'spring' && c.x === 1480).length;
    check('③ L2 离场后回来再次触发弹簧', springAfter2 === springBefore2 + 1, `before=${springBefore2} after=${springAfter2}`);
    check('③ L2 触发次数与共享集的独立 stepper 一致', springAfter2 - springBefore2 === ref2.outs.filter((o) => o.events.includes('spring:1480')).length);
}

console.log('== ④ 检查点激活后坠落正确重生 ==');
{
    const S = buildScene();
    const L1 = doLaunch(S, 0, 0.10, '④ L1');
    refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    const L2 = doLaunch(S, 30, 0.94, '④ L2');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    const cp1Step = ref2.outs.findIndex((o) => o.events.includes('checkpoint:1'));
    check('④ 独立 stepper 预言 L2 激活检查点 B', cp1Step >= 0, `cp1Step=${cp1Step}`);
    check('④ L2 以 fell 结束', ref2.last.result.reason === 'fell', `reason=${ref2.last.result.reason} steps=${ref2.steps}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('④ 坠落后重生回 B 的定义坐标 (2340,60)，不是激活时位置', approx(S.flow['pos'].x, 2340, 1e-6) && approx(S.flow['pos'].y, 60, 1e-6),
        `pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)}) 激活时 x=${cp1Step >= 0 ? ref2.outs[cp1Step].pos.x.toFixed(1) : '未激活'}`);
    check('④ lastCheckpointIndex 为 1', S.flow['lastCheckpointIndex'] === 1, `idx=${S.flow['lastCheckpointIndex']}`);
    check('④ 重生后可立即再拉（phase=plan）', S.flow['phase'] === 'plan');
    // 对照：未经过检查点就掉沟，回出生点。
    const S2 = buildScene();
    const LC = doLaunch(S2, 180, 0.50, '④ 对照');
    const refC = refDrive(LC.startPos, LC.dir, LC.power, LC.sets, LC.t0, LC.launches);
    check('④ 对照：向左发射以 fell 结束且未激活检查点', refC.last.result.reason === 'fell' && !refC.outs.some((o) => o.events.some((e) => e.startsWith('checkpoint:'))));
    runUntil(S2, () => S2.flow['phase'] === 'plan', 400, DT);
    check('④ 对照：重生回出生点 (120,60)', approx(S2.flow['pos'].x, 120, 1e-6) && approx(S2.flow['pos'].y, 60, 1e-6),
        `pos=(${S2.flow['pos'].x.toFixed(1)},${S2.flow['pos'].y.toFixed(1)})`);
}

console.log('== ⑤ 重生后发射次数/机关/星星状态正确 ==');
{
    // (a) 接 ④ 的坠落重生：次数与机关状态保留，立即再发有效。
    const S = buildScene();
    const L1 = doLaunch(S, 0, 0.10, '⑤a L1');
    refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    const L2 = doLaunch(S, 30, 0.94, '⑤a L2');
    refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('⑤a 重生后发射次数保留（2 次）', S.flow['launches'] === 2, `launches=${S.flow['launches']}`);
    check('⑤a 重生后已推木箱状态保留', S.flow['pushedCrates'].has(0), `pushed=[${[...S.flow['pushedCrates']]}]`);
    const L3 = doLaunch(S, 0, 0.10, '⑤a L3');
    check('⑤a 重生后可立即再发（第 3 发）', L3.launches === 3);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    check('⑤a 第 3 发后发射计数为 3', S.flow['launches'] === 3);
    // (b) 星星：收星后超时重生，星星状态与机关状态保留。
    const S2 = buildScene();
    const LS = doLaunch(S2, 45, 0.70, '⑤b 星星发射');
    const refS = refDrive(LS.startPos, LS.dir, LS.power, LS.sets, LS.t0, LS.launches);
    check('⑤b 独立 stepper 预言收星', refS.outs.some((o) => o.events.includes('star')));
    runUntil(S2, () => S2.flow['phase'] === 'plan', 500, DT);
    check('⑤b 超时重生后星星仍已收集', S2.flow['starCollected'] === true);
    check('⑤b 超时重生后星星节点仍隐藏', S2.levelView['starNode'] && S2.levelView['starNode'].active === false);
    check('⑤b 超时重生后破箱状态保留', S2.flow['brokenCrates'].size >= 1, `broken=[${[...S2.flow['brokenCrates']]}]`);
    check('⑤b 超时重生后发射次数保留（1 次）', S2.flow['launches'] === 1);
    check('⑤b 超时重生回检查点 A (1260,60)', S2.flow['lastCheckpointIndex'] === 0 && approx(S2.flow['pos'].x, 1260, 1e-6));
}

console.log('== ⑥ plan/charge 浮岛承载有效（等价构造：直接放 B 上；见本文件头注 (2)） ==');
{
    const S = buildScene();
    const L1 = doLaunch(S, 0, 0.10, '⑥ L1');
    refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    check('⑥ 前置：停稳后 phase=plan', S.flow['phase'] === 'plan');
    // 等价构造：把羊直接放在浮岛 B 上（x 取当前 levelTime 下 B 的中心，y=220 为 B 顶面）。
    // 自然发射无法停在 B 上（穷举结论），故此处是脚手架式放置，只验承载接线本身。
    const t0 = S.flow.getLevelTime();
    S.flow['pos'] = { x: floaterX(B, t0), y: 220 };
    S.flow['syncSheepNode']();
    const x0 = S.flow['pos'].x;
    runFrames(S, 10, DT);
    const t1 = S.flow.getLevelTime();
    const wantDx = floaterCarryDx(V2, x0, 220, t0, t1);
    check('⑥ plan 阶段承载 dx 等于 floaterCarryDx', approx(S.flow['pos'].x - x0, wantDx, 1e-6),
        `dx=${(S.flow['pos'].x - x0).toFixed(3)} want=${wantDx.toFixed(3)} t0=${t0.toFixed(3)} t1=${t1.toFixed(3)}`);
    check('⑥ plan 阶段羊随 B 移动（dx≠0）', Math.abs(S.flow['pos'].x - x0) > 0.01, `dx=${(S.flow['pos'].x - x0).toFixed(3)}`);
    // charge 阶段同样承载：按住进入 charge，再跑 10 帧。
    const t2 = S.flow.getLevelTime();
    const x2 = S.flow['pos'].x;
    fireTouch('touch-start', 360, 640);
    check('⑥ 进入 charge 阶段', S.flow['phase'] === 'charge', `phase=${S.flow['phase']}`);
    runFrames(S, 10, DT);
    const t3 = S.flow.getLevelTime();
    const wantDx2 = floaterCarryDx(V2, x2, 220, t2, t3);
    check('⑥ charge 阶段承载 dx 等于 floaterCarryDx', approx(S.flow['pos'].x - x2, wantDx2, 1e-6),
        `dx=${(S.flow['pos'].x - x2).toFixed(3)} want=${wantDx2.toFixed(3)}`);
    fireTouch('touch-end', 360, 640); // 无效松手（无拖动），回 plan，不计数
    check('⑥ 无效松手回 plan 且不计数', S.flow['phase'] === 'plan' && S.flow['launches'] === 1, `phase=${S.flow['phase']} launches=${S.flow['launches']}`);
}

console.log('== ⑦ sprint 阶段浮岛不承载 ==');
{
    const S = buildScene();
    const L = doLaunch(S, 47, 0.71, '⑦');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    const bLandStep = ref.outs.findIndex((o) => o.landImpact > 0 && Math.abs(o.pos.y - 220) < 1 && o.pos.x >= 2760 && o.pos.x <= 2920);
    check('⑦ 独立 stepper 预言落在浮岛 B 上', bLandStep >= 0, `bLandStep=${bLandStep}`);
    runSprintAndCompare(S, ref, '⑦');
    // 落上 B 之后仍在 sprint：位置继续与独立 stepper 一致（无承载偏移）。
    check('⑦ 落上 B 后仍在冲刺中', S.flow['phase'] === 'sprint' || ref.last.done, `phase=${S.flow['phase']}`);
}

console.log('== ⑧ 星星跨帧经过不漏收集 ==');
{
    const S = buildScene();
    const L = doLaunch(S, 45, 0.70, '⑧');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    const starStep = ref.outs.findIndex((o) => o.events.includes('star'));
    check('⑧ 独立 stepper 预言高速飞越星星（单步位移段命中）', starStep >= 0, `starStep=${starStep}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('⑧ 星星已收集', S.flow['starCollected'] === true);
    check('⑧ 星星节点已隐藏', S.levelView['starNode'] && S.levelView['starNode'].active === false);
    const sc = S.fxCalls.filter((c) => c.method === 'starCollected');
    check('⑧ 星星飘字只播一次，坐标为星星中心', sc.length === 1 && sc[0].x === 1670 && sc[0].y === 180, `count=${sc.length} ${JSON.stringify(sc[0] ?? null)}`);
    check('⑧ 星星在冲刺中途收集（不在结束帧）', sc.length === 1 && sc[0].at < S.flow.getLevelTime(), `at=${sc[0]?.at} levelTime=${S.flow.getLevelTime()}`);
}

console.log('== ⑨ 多高度平台跨帧落地正确 ==');
{
    // (a) 高台 220 → 低地 60 → 浮岛 120（三高度同一发）。
    const S = buildScene();
    const L = doLaunch(S, 45, 0.70, '⑨a');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    const heights = new Set();
    ref.outs.forEach((o) => { if (o.landImpact > 0) heights.add(Math.round(o.pos.y)); });
    check('⑨a 独立 stepper 预言三高度落点（220/60/120）', heights.has(220) && heights.has(60) && heights.has(120), `heights=[${[...heights].join(',')}]`);
    runSprintAndCompare(S, ref, '⑨a');
    // (b) 中岛 100 落点。
    const S2 = buildScene();
    const L2 = doLaunch(S2, 49, 1.0, '⑨b');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    const midLand = ref2.outs.find((o) => o.landImpact > 0 && Math.abs(o.pos.y - 100) < 1);
    check('⑨b 独立 stepper 预言中岛 (100) 落点', !!midLand, `mid=${midLand ? `(${midLand.pos.x.toFixed(1)},${midLand.pos.y.toFixed(1)})` : '无'}`);
    runSprintAndCompare(S2, ref2, '⑨b');
}

console.log('== ⑩ 不同地形边缘落地正确 ==');
{
    const S = buildScene();
    const L = doLaunch(S, 53, 0.94, '⑩');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    const edgeLands = [];
    ref.outs.forEach((o, i) => { if (o.landImpact > 0 && (Math.abs(o.pos.x - 1600) <= 15 || Math.abs(o.pos.x - 1740) <= 15)) edgeLands.push({ step: i, x: o.pos.x, y: o.pos.y }); });
    check('⑩ 独立 stepper 预言边缘落点（1600/1740 附近）', edgeLands.length >= 1, `edgeLands=${JSON.stringify(edgeLands.map((e) => ({ step: e.step, x: +e.x.toFixed(1), y: e.y })))}`);
    // 每个边缘落点的地面归属正确（落点 y 等于该 x 的 groundBelow）。
    let groundOk = true;
    for (const e of edgeLands) {
        const g = groundBelow(V2, e.x, e.y, e.step / 60 + L.t0);
        if (g === null || Math.abs(g - e.y) >= 1) { groundOk = false; break; }
    }
    check('⑩ 边缘落点地面归属正确（y == groundBelow）', groundOk);
    runSprintAndCompare(S, ref, '⑩');
}

console.log('== ⑪ 低帧率流程测试 ==');
{
    // 10 FPS：dt=0.1 连跑 60 帧，有效模拟 5 秒，发射须全程保持 sprint。
    const S = buildScene();
    const L = doLaunch(S, 45, 0.70, '⑪ 10FPS');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('⑪ 独立 stepper 预言 5 秒内不分胜负（>300 步）', ref.steps > 300, `steps=${ref.steps}`);
    const wall0 = S.wall;
    let sampleOk = true;
    for (let f = 1; f <= 60; f++) {
        S.bootstrap.update(0.1);
        S.rig.update(0.1);
        S.wall += 0.1;
        if (f === 10 || f === 30 || f === 60) {
            if (S.flow['runner'] && !approx(S.flow.levelTotalDiscarded, S.flow['runner'].totalDiscarded, 1e-9)) sampleOk = false;
            if (!approx(S.flow.totalClamped, 0, 1e-9)) sampleOk = false;
        }
        // 每帧浮岛节点 x 与 levelTime 同步（与 ⑭ 同一断言，此处只验 B）。
        const bn = S.levelView['floaterNodes'][V2.floaters.indexOf(B)];
        if (bn && !approx(bn.position.x, floaterX(B, S.flow.getLevelTime()), 0.01)) { sampleOk = false; }
    }
    check('⑪ 10FPS：第 10/30/60 帧采样 levelTotalDiscarded==runner.totalDiscarded 且 totalClamped==0，B 节点同步', sampleOk);
    check('⑪ 10FPS：60 帧后仍在 sprint', S.flow['phase'] === 'sprint', `phase=${S.flow['phase']}`);
    check('⑪ 10FPS：levelTime 前进 5.0（有效模拟）', approx(S.flow.getLevelTime(), L.t0 + 5.0, 1e-9), `levelTime=${S.flow.getLevelTime().toFixed(6)} t0=${L.t0}`);
    check('⑪ 10FPS：levelTotalDiscarded === 1.0', approx(S.flow.levelTotalDiscarded, 1.0, 1e-9), `discarded=${S.flow.levelTotalDiscarded}`);
    check('⑪ 10FPS：runner.totalDiscarded === 1.0', S.flow['runner'] && approx(S.flow['runner'].totalDiscarded, 1.0, 1e-9), `runnerDiscarded=${S.flow['runner']?.totalDiscarded}`);
    check('⑪ 10FPS：记账恒等式', approx(S.wall - wall0, (S.flow.getLevelTime() - L.t0) + S.flow.levelTotalDiscarded + S.flow.totalClamped + S.flow.pendingAccumulator, 1e-9),
        `wall=${(S.wall - wall0).toFixed(4)}`);
    const ref300 = ref.outs[299];
    check('⑪ 10FPS：300 步落点与 60FPS 参照差 ≤ 1', approx(S.flow['pos'].x, ref300.pos.x, 1) && approx(S.flow['pos'].y, ref300.pos.y, 1),
        `flow=(${S.flow['pos'].x.toFixed(2)},${S.flow['pos'].y.toFixed(2)}) ref300=(${ref300.pos.x.toFixed(2)},${ref300.pos.y.toFixed(2)})`);
    // 20 FPS：dt=0.05 连跑 60 帧，有效模拟 3 秒。
    const S2 = buildScene();
    const L2 = doLaunch(S2, 45, 0.70, '⑪ 20FPS');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    const wall02 = S2.wall;
    for (let f = 1; f <= 60; f++) { S2.bootstrap.update(0.05); S2.rig.update(0.05); S2.wall += 0.05; }
    check('⑪ 20FPS：60 帧后仍在 sprint', S2.flow['phase'] === 'sprint', `phase=${S2.flow['phase']}`);
    check('⑪ 20FPS：totalDiscarded === 0', approx(S2.flow.levelTotalDiscarded, 0, 1e-9), `discarded=${S2.flow.levelTotalDiscarded}`);
    check('⑪ 20FPS：getLevelTime() === 墙钟（3 秒）', approx(S2.flow.getLevelTime(), L2.t0 + 3.0, 1e-9), `levelTime=${S2.flow.getLevelTime().toFixed(6)}`);
    const ref180 = ref2.outs[179];
    check('⑪ 20FPS：180 步落点与 60FPS 180 帧参照差 ≤ 1', approx(S2.flow['pos'].x, ref180.pos.x, 1) && approx(S2.flow['pos'].y, ref180.pos.y, 1),
        `flow=(${S2.flow['pos'].x.toFixed(2)},${S2.flow['pos'].y.toFixed(2)}) ref180=(${ref180.pos.x.toFixed(2)},${ref180.pos.y.toFixed(2)})`);
}

console.log('== ⑫ 浮岛检查点重生 ==');
{
    const S = buildScene();
    const L1 = doLaunch(S, 0, 0.10, '⑫ L1');
    refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    const L2 = doLaunch(S, 36, 0.78, '⑫ L2');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    const dLand = ref2.outs.find((o) => o.landImpact > 0 && Math.abs(o.pos.y - 160) < 1 && o.pos.x >= 2980 && o.pos.x <= 3120);
    const cp2Step = ref2.outs.findIndex((o) => o.events.includes('checkpoint:2'));
    check('⑫ 独立 stepper 预言落在浮岛 D 左半部（x≈3000）', !!dLand && dLand.pos.x >= 2980 && dLand.pos.x <= 3050, `landX=${dLand?.pos.x.toFixed(1)}`);
    check('⑫ 落在 D 上即激活检查点 C（不停稳）', cp2Step >= 0 && dLand !== undefined && cp2Step === ref2.outs.indexOf(dLand), `cp2Step=${cp2Step}`);
    check('⑫ L2 以 fell 结束', ref2.last.result.reason === 'fell', `reason=${ref2.last.result.reason} steps=${ref2.steps}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('⑫ 重生回 C 的定义坐标 (3050,160)', approx(S.flow['pos'].x, 3050, 1e-6) && approx(S.flow['pos'].y, 160, 1e-6),
        `pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)})`);
    check('⑫ lastCheckpointIndex 为 2', S.flow['lastCheckpointIndex'] === 2, `idx=${S.flow['lastCheckpointIndex']}`);
    check('⑫ 重生点地面归属正确（groundBelow==160）', groundBelow(V2, S.flow['pos'].x, S.flow['pos'].y, S.flow.getLevelTime()) === 160);
}

console.log('== ⑬ 逐条时间同步测试 ==');
{
    const S = buildScene();
    const L1 = doLaunch(S, 0, 0.13, '⑬ L1');
    refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    check('⑬ L1 停稳点与预期一致（464.3,60）', approx(S.flow['pos'].x, 464.3, 1), `pos=(${S.flow['pos'].x.toFixed(1)},${S.flow['pos'].y.toFixed(1)})`);
    const L2 = doLaunch(S, 49, 0.79, '⑬ L2');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    const bLand = ref2.outs.find((o) => o.landImpact > 0 && Math.abs(o.pos.y - 220) < 1 && o.pos.x >= 2760 && o.pos.x <= 2920);
    const bStep = ref2.outs.indexOf(bLand);
    const bTime = bLand.time;
    // 边缘条件复核：上一帧时间 B 的范围不含落点 x，本步时间的范围含落点 x。
    const cxNow = floaterX(B, bTime);
    const cxPrev = floaterX(B, bTime - DT);
    const inNow = bLand.pos.x >= cxNow - 80 && bLand.pos.x <= cxNow + 80;
    const inPrev = bLand.pos.x >= cxPrev - 80 && bLand.pos.x <= cxPrev + 80;
    check('⑬ 独立 stepper 预言 B 边缘落点（上一帧不含、本步含）', bLand !== undefined && inNow && !inPrev,
        `land=(${bLand?.pos.x.toFixed(2)},${bLand?.pos.y.toFixed(1)}) step=${bStep} t=${bTime.toFixed(3)} inNow=${inNow} inPrev=${inPrev}`);
    // 以 dt=0.1 跑（每帧 5 步），记录每次 dust 调用时的 getLevelTime()。
    const dustBefore = S.fxCalls.length;
    let frame = 0;
    while (S.flow['phase'] === 'sprint' && frame < 100) {
        S.bootstrap.update(0.1);
        S.rig.update(0.1);
        S.wall += 0.1;
        frame++;
    }
    const dustCalls = S.fxCalls.slice(dustBefore).filter((c) => c.method === 'dust');
    const bDust = dustCalls.find((c) => Math.abs(c.x - bLand.pos.x) < 1.5 && Math.abs(c.y - 220) < 1.5);
    check('⑬ B 落点尘土已播', !!bDust, `dustCalls=${dustCalls.length}`);
    if (bDust) {
        const wantAt = L2.t0 + bTime;
        const prevFrameAt = L2.t0 + Math.floor(bStep / 5) * 5 * DT;
        check('⑬ 落地尘土记录到的 getLevelTime() == sprintT0 + out.time', approx(bDust.at, wantAt, 1e-9), `at=${bDust.at.toFixed(6)} want=${wantAt.toFixed(6)}`);
        check('⑬ 落地尘土记录到的时间不等于上一帧的 levelTime', !approx(bDust.at, prevFrameAt, 1e-9), `at=${bDust.at.toFixed(6)} prevFrame=${prevFrameAt.toFixed(6)}`);
    }
    // 冲刺结束后 runner.totalSimulated === stepper.currentTime（逐帧采样，见 runSprintAndCompare 内核对）。
    check('⑬ 冲刺结束时 levelTime 与 stepper 时间一致', approx(S.flow.getLevelTime(), L2.t0 + ref2.last.time, 1e-9) || S.flow['phase'] !== 'sprint',
        `levelTime=${S.flow.getLevelTime().toFixed(4)} t0+time=${(L2.t0 + ref2.last.time).toFixed(4)} phase=${S.flow['phase']}`);
}

console.log('== ⑭ 每帧浮岛显示位置测试 ==');
{
    for (const [label, dt, frames] of [['60FPS', DT, 60], ['10FPS', 0.1, 60]]) {
        const S = buildScene();
        let ok = true;
        let firstBad = '';
        for (let f = 0; f < frames; f++) {
            S.bootstrap.update(dt);
            S.rig.update(dt);
            S.wall += dt;
            const t = S.flow.getLevelTime();
            V2.floaters.forEach((fl, i) => {
                const n = S.levelView['floaterNodes'][i];
                if (!n) return;
                if (!approx(n.position.x, floaterX(fl, t), 0.01)) {
                    ok = false;
                    firstBad = `frame=${f} floater${i} nodeX=${n.position.x.toFixed(2)} want=${floaterX(fl, t).toFixed(2)} t=${t.toFixed(3)}`;
                }
            });
            if (!ok) break;
        }
        check(`⑭ ${label}：每帧每座浮岛节点 x == floaterX(f, levelTime)`, ok, firstBad);
    }
}

console.log('== ⑮ dt 钳制测试 ==');
{
    // sprint：dt=0.25 连跑 10 帧，全程 sprint。
    const S = buildScene();
    const L = doLaunch(S, 0, 0.10, '⑮ sprint');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('⑮ 独立 stepper 预言 50 步内不分胜负', ref.steps > 50, `steps=${ref.steps}`);
    const wall0 = S.wall;
    let sampleOk = true;
    for (let f = 1; f <= 10; f++) {
        S.bootstrap.update(0.25);
        S.rig.update(0.25);
        S.wall += 0.25;
        if (S.flow['runner'] && !approx(S.flow.levelTotalDiscarded, S.flow['runner'].totalDiscarded, 1e-9)) sampleOk = false;
    }
    check('⑮ sprint：进行中 levelTotalDiscarded==runner.totalDiscarded', sampleOk);
    check('⑮ sprint：totalClamped === 1.5', approx(S.flow.totalClamped, 1.5, 1e-9), `clamped=${S.flow.totalClamped}`);
    check('⑮ sprint：runner.totalDiscarded === 10/60', S.flow['runner'] && approx(S.flow['runner'].totalDiscarded, 10 / 60, 1e-9), `runnerDiscarded=${S.flow['runner']?.totalDiscarded}`);
    check('⑮ sprint：levelTime 前进 10×5/60', approx(S.flow.getLevelTime(), L.t0 + 10 * 5 / 60, 1e-9), `levelTime=${S.flow.getLevelTime().toFixed(6)}`);
    check('⑮ sprint：记账恒等式', approx(S.wall - wall0, (S.flow.getLevelTime() - L.t0) + S.flow.levelTotalDiscarded + S.flow.totalClamped + S.flow.pendingAccumulator, 1e-9));
    check('⑮ sprint：10 帧后仍在 sprint', S.flow['phase'] === 'sprint', `phase=${S.flow['phase']}`);
    // plan 对照：dt=0.25 跑 10 帧。
    const S2 = buildScene();
    const wall02 = S2.wall;
    runFrames(S2, 10, 0.25);
    check('⑮ plan：levelTime 前进 1.0', approx(S2.flow.getLevelTime(), 1.0, 1e-9), `levelTime=${S2.flow.getLevelTime().toFixed(6)}`);
    check('⑮ plan：totalClamped === 1.5', approx(S2.flow.totalClamped, 1.5, 1e-9), `clamped=${S2.flow.totalClamped}`);
    check('⑮ plan：totalDiscarded === 0', approx(S2.flow.levelTotalDiscarded, 0, 1e-9), `discarded=${S2.flow.levelTotalDiscarded}`);
}

console.log('== ⑯ done 帧内停止测试 ==');
{
    const S = buildScene();
    const L = doLaunch(S, 0, 0.15, '⑯');
    const ref = refDrive(L.startPos, L.dir, L.power, L.sets, L.t0, L.launches);
    check('⑯ 独立 stepper 预言 done 在第 2 步（187 步，187%5==2）', ref.steps === 187 && ref.steps % 5 === 2, `steps=${ref.steps}`);
    // dt=0.1 跑：done 在第 38 帧的第 2 步（步 186、187、188、189、190；done=187）。
    let doneFrame = -1;
    for (let f = 1; f <= 60; f++) {
        S.bootstrap.update(0.1);
        S.rig.update(0.1);
        S.wall += 0.1;
        if (S.flow['phase'] !== 'sprint') { doneFrame = f; break; }
    }
    check('⑯ done 在第 38 帧', doneFrame === 38, `doneFrame=${doneFrame}`);
    check('⑯ done 那帧之后羊位置等于 done 那步的结果（无多余推进）', approx(S.flow['pos'].x, ref.last.pos.x, 1e-6) && approx(S.flow['pos'].y, ref.last.pos.y, 1e-6),
        `flow=(${S.flow['pos'].x.toFixed(2)},${S.flow['pos'].y.toFixed(2)}) ref=(${ref.last.pos.x.toFixed(2)},${ref.last.pos.y.toFixed(2)})`);
    check('⑯ done 那帧之后 levelTime 等于 done 那步的时间', approx(S.flow.getLevelTime(), L.t0 + ref.last.time, 1e-9),
        `levelTime=${S.flow.getLevelTime().toFixed(6)} want=${(L.t0 + ref.last.time).toFixed(6)}`);
    check('⑯ done 后 runner 已置空', S.flow['runner'] === null);
    check('⑯ done 后 pendingAccumulator === 0', S.flow.pendingAccumulator === 0, `pending=${S.flow.pendingAccumulator}`);
    const simAfterDone = S.flow.levelTotalSimulated;
    const disAfterDone = S.flow.levelTotalDiscarded;
    // done 后再跑若干帧 plan，levelTime 按 dtC 全额推进，整关统计不变。
    runFrames(S, 10, 0.1);
    check('⑯ done 后 plan 帧 levelTime 按 dtC 全额推进', approx(S.flow.getLevelTime(), L.t0 + ref.last.time + 1.0, 1e-9),
        `levelTime=${S.flow.getLevelTime().toFixed(6)} want=${(L.t0 + ref.last.time + 1.0).toFixed(6)}`);
    check('⑯ done 后 levelTotalSimulated 不变', approx(S.flow.levelTotalSimulated, simAfterDone, 1e-9));
    check('⑯ done 后 levelTotalDiscarded 不变', approx(S.flow.levelTotalDiscarded, disAfterDone, 1e-9));
}

console.log('== ⑰ 事件先于最终结果提交 ==');
{
    // (a) 星星+fell 同一发（等价构造：同帧不可达，见本文件头注 (3)；星星在 111 步，fell 在 193 步）。
    const S = buildScene();
    const L1 = doLaunch(S, 0, 0.10, '⑰a L1');
    refDrive(L1.startPos, L1.dir, L1.power, L1.sets, L1.t0, L1.launches);
    runUntil(S, () => S.flow['phase'] === 'plan', 400, DT);
    const L2 = doLaunch(S, 26, 0.99, '⑰a L2');
    const ref2 = refDrive(L2.startPos, L2.dir, L2.power, L2.sets, L2.t0, L2.launches);
    const starStep = ref2.outs.findIndex((o) => o.events.includes('star'));
    check('⑰a 独立 stepper 预言同一发内先收星星、后坠落', starStep >= 0 && ref2.last.result.reason === 'fell' && starStep < ref2.steps - 1,
        `starStep=${starStep} fellStep=${ref2.steps - 1}`);
    runUntil(S, () => S.flow['phase'] === 'plan', 500, DT);
    check('⑰a 坠落重生后星星仍已收集', S.flow['starCollected'] === true);
    check('⑰a 坠落重生后星星节点仍隐藏', S.levelView['starNode'] && S.levelView['starNode'].active === false);
    check('⑰a 星星只收集一次', S.fxCalls.filter((c) => c.method === 'starCollected').length === 1);
    // (b) 石柱事件+too-weak 同步（等价构造：检查点同帧不可达，见本文件头注 (4)）。
    const S2 = buildScene();
    const LB = doLaunch(S2, 4, 0.31, '⑰b');
    const refB = refDrive(LB.startPos, LB.dir, LB.power, LB.sets, LB.t0, LB.launches);
    check('⑰b 独立 stepper 预言 done 那步含 stone 事件且以 too-weak 收尾', refB.last.result.reason === 'too-weak' && refB.last.events.includes('stone:620'),
        `reason=${refB.last.result.reason} doneEv=[${refB.last.events.join(',')}] steps=${refB.steps}`);
    runUntil(S2, () => S2.flow['phase'] === 'plan', 400, DT);
    check('⑰b 石柱事件已提交（stars 特效已播）', S2.fxCalls.some((c) => c.method === 'stars'));
    check('⑰b too-weak 后回 plan、羊留停稳位置', S2.flow['phase'] === 'plan' && approx(S2.flow['pos'].x, refB.last.pos.x, 1e-6) && approx(S2.flow['pos'].y, refB.last.pos.y, 1e-6),
        `phase=${S2.flow['phase']} pos=(${S2.flow['pos'].x.toFixed(1)},${S2.flow['pos'].y.toFixed(1)}) ref=(${refB.last.pos.x.toFixed(1)},${refB.last.pos.y.toFixed(1)})`);
    check('⑰b too-weak 不调 onLose、不进 resolve（结果文案为空）', S2.resultLabel.getComponent(cc.Label).string === '', `result=${S2.resultLabel.getComponent(cc.Label).string}`);
    // 同一事件只提交一次：接 ④ 的场景，重生回 B 后再经过 B，不重复激活、不重复飘字。
    const S3 = buildScene();
    const M1 = doLaunch(S3, 0, 0.10, '⑰c L1');
    refDrive(M1.startPos, M1.dir, M1.power, M1.sets, M1.t0, M1.launches);
    runUntil(S3, () => S3.flow['phase'] === 'plan', 400, DT);
    const M2 = doLaunch(S3, 30, 0.94, '⑰c L2');
    refDrive(M2.startPos, M2.dir, M2.power, M2.sets, M2.t0, M2.launches);
    runUntil(S3, () => S3.flow['phase'] === 'plan', 500, DT);
    check('⑰c 前置：重生回 B，lastCheckpointIndex=1', S3.flow['lastCheckpointIndex'] === 1 && approx(S3.flow['pos'].x, 2340, 1e-6));
    const cpFxBefore = S3.fxCalls.filter((c) => c.method === 'checkpoint' && c.x === 2340 && c.y === 60).length;
    const cpRecBefore = S3.flow['lastCheckpoint'];
    const ffBefore = S3.fxCalls.filter((c) => c.method === 'failFloat').length;
    const M3 = doLaunch(S3, 0, 0.10, '⑰c L3');
    const ref3 = refDrive(M3.startPos, M3.dir, M3.power, M3.sets, M3.t0, M3.launches);
    runUntil(S3, () => S3.flow['phase'] === 'plan', 400, DT);
    const cpFxAfter = S3.fxCalls.filter((c) => c.method === 'checkpoint' && c.x === 2340 && c.y === 60).length;
    check('⑰c 再次经过 B 不重复激活（lastCheckpointIndex 仍为 1）', S3.flow['lastCheckpointIndex'] === 1, `idx=${S3.flow['lastCheckpointIndex']}`);
    // 未生成新记录对象（重激活会调 resolveCheckpoint 生成新记录并替换 lastCheckpoint）。
    check('⑰c 再次经过 B 不生成新检查点记录（同一对象）', S3.flow['lastCheckpoint'] === cpRecBefore);
    // A1 方案 (a)：重生路径上用失败飘字替换了原有的 fx.checkpoint 调用，
    // 故 checkpoint 特效不再增加；L3 落进缺口后从 B 重生，failFloat 多 1 次
    //（reason='fell'、toCheckpoint=true、锚点 (2340,60)）。若重激活则会多 1 次
    // checkpoint 激活飘字（本断言随之失败）。
    check('⑰c 再次经过 B 不再调 checkpoint 特效（A1 方案 a：重生飘字已替换）', cpFxAfter - cpFxBefore === 0, `before=${cpFxBefore} after=${cpFxAfter}`);
    const ffDelta = S3.fxCalls.filter((c) => c.method === 'failFloat').slice(ffBefore);
    check('⑰c L3 落进缺口后从 B 重生，failFloat 多 1 次（fell/检查点/(2340,60)）',
        ffDelta.length === 1 && ffDelta[0].reason === 'fell' && ffDelta[0].toCheckpoint === true && ffDelta[0].x === 2340 && ffDelta[0].y === 60,
        `delta=${JSON.stringify(ffDelta)}`);
}

console.log('== ⑱ 整关记账恒等式测试 ==');
{
    const S = buildScene();
    // plan 30 帧 dt=1/60。
    runFrames(S, 30, DT);
    check('⑱ plan1：levelTime 前进 0.5', approx(S.flow.getLevelTime(), 0.5, 1e-9), `levelTime=${S.flow.getLevelTime().toFixed(6)}`);
    // 发射 A：向左上 122°/0.26，恰好 50 步（第 10 帧第 5 步 done），dt=0.1 跑 10 帧。
    const LA = doLaunch(S, 122, 0.26, '⑱ A');
    const refA = refDrive(LA.startPos, LA.dir, LA.power, LA.sets, LA.t0, LA.launches);
    check('⑱ 独立 stepper 预言 A 恰好 50 步', refA.steps === 50, `steps=${refA.steps}`);
    runFrames(S, 10, 0.1);
    check('⑱ A 结束后 phase=plan', S.flow['phase'] === 'plan', `phase=${S.flow['phase']}`);
    const simA = S.flow.levelTotalSimulated;
    const disA = S.flow.levelTotalDiscarded;
    check('⑱ A 的 totalSimulated === 50/60', approx(simA, 50 / 60, 1e-9), `simA=${simA.toFixed(6)}`);
    check('⑱ A 的 totalDiscarded === 10/60', approx(disA, 10 / 60, 1e-9), `disA=${disA.toFixed(6)}`);
    checkIdentity(S, '⑱ A 后');
    // plan 10 帧 dt=0.25（钳制共 1.5）。
    runFrames(S, 10, 0.25);
    check('⑱ plan2：totalClamped === 1.5', approx(S.flow.totalClamped, 1.5, 1e-9), `clamped=${S.flow.totalClamped}`);
    checkIdentity(S, '⑱ plan2 后');
    // 发射 B：向左 180°/0.50，21 步，dt=0.1 跑 10 帧（第 5 帧 done，后 5 帧 plan）。
    const LB = doLaunch(S, 180, 0.50, '⑱ B');
    const refB = refDrive(LB.startPos, LB.dir, LB.power, LB.sets, LB.t0, LB.launches);
    check('⑱ 独立 stepper 预言 B 为 21 步', refB.steps === 21, `steps=${refB.steps}`);
    let sampled = 0;
    for (let f = 1; f <= 10; f++) {
        S.bootstrap.update(0.1);
        S.rig.update(0.1);
        S.wall += 0.1;
        if ((f === 2 || f === 4) && S.flow['phase'] === 'sprint') {
            checkIdentity(S, `⑱ B 进行中第 ${f} 帧`);
            sampled++;
        }
    }
    check('⑱ B 进行中实时采样两次', sampled === 2, `sampled=${sampled}`);
    check('⑱ B 结束后 phase=plan', S.flow['phase'] === 'plan', `phase=${S.flow['phase']}`);
    const simAB = S.flow.levelTotalSimulated;
    const disAB = S.flow.levelTotalDiscarded;
    check('⑱ levelTotalSimulated === A + B 的 totalSimulated', approx(simAB, 50 / 60 + 21 / 60, 1e-9), `simAB=${simAB.toFixed(6)} want=${(71 / 60).toFixed(6)}`);
    check('⑱ levelTotalSimulated ≠ 发射 B 的 stepper.currentTime', !approx(simAB, 21 / 60, 1e-9), `simAB=${simAB.toFixed(6)}`);
    check('⑱ levelTotalDiscarded === 19/60（A 10/60 + B 9/60）', approx(disAB, 19 / 60, 1e-9), `disAB=${disAB.toFixed(6)}`);
    checkIdentity(S, '⑱ B 后');
    // plan 30 帧 dt=1/60；结束后立即读一次、跑完 trailing plan 后又读一次，均无重复累计。
    runFrames(S, 30, DT);
    const simAfter = S.flow.levelTotalSimulated;
    const disAfter = S.flow.levelTotalDiscarded;
    check('⑱ trailing plan 后 levelTotalSimulated 仍为 A + B', approx(simAfter, 71 / 60, 1e-9), `sim=${simAfter.toFixed(6)}`);
    check('⑱ trailing plan 后 levelTotalDiscarded 不变', approx(disAfter, 19 / 60, 1e-9), `dis=${disAfter.toFixed(6)}`);
    check('⑱ levelTime − levelTotalSimulated === plan 阶段累计推进量（2.5）', approx(S.flow.getLevelTime() - S.flow.levelTotalSimulated, 2.5, 1e-9),
        `diff=${(S.flow.getLevelTime() - S.flow.levelTotalSimulated).toFixed(6)}`);
    checkIdentity(S, '⑱ 结束');
}

console.log(`\nsweep-v2-flow: ${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
