// 阶段 1 扫测：新 stepper（12 步顺序）+ fixed-timestep 审计量 + LevelSession。
// 跑法：先 tsc -p tsconfig.json（输出到 tools/verify/dist），再 node tools/verify/sweep-v2-stepper.mjs
// 覆盖计划 v7 §4 阶段 1 的 ①–⑫ 项与 T1–T6。
//
// 构造说明（T1–T4）：
// 本文件 T1–T4 用的是**等价测试构造：弱发射后水平滑行停稳**，**未验证原计划的
// 抛物线落地场景**——不得声称验证了原计划场景。原计划写法与等价构造的区分见下。
// 计划原文写"以一发抛物线让羊落在检查点上，且落地时 |vel.x| 经摩擦后 < 20"。
// 按本引擎物理逐项核算，该字面构造不可行：最小初速 260（power 0 时）×蓬松羊
// maxSpeed 0.95 = 247，抛物线落地要同时满足 |vx|<20（需 dir.x<0.085）与弹跳
// 杀死（落地 |vy|<60/0.9≈67，需 dir.y<0.27），而 dir 是单位向量，两者不能
// 同时成立；高抛则因 restitution 0.9 多弹跳、6 秒内停不下来（实测 power 0.5
// 近垂直发射 6 秒后仍在 y≈94–146 弹跳，判 timeout）。故 T1–T4 改用等价的
// 滑行停稳构造：同一发平地弱发射（power 0.1，自 (120,60) 出发，实测停稳点
// x_stop=484.4995，倒数第二帧 484.169，停稳耗时 3.433 秒），检查点/星星/旗
// 按停稳点精确定位，使"停稳帧 = 首次满足条件帧"。断言的 observable 与计划
// 一致（同帧事件 + 最终结果 + 优先级，全部用真实 SprintStepper 跑出），构造偏差见汇报。
// 其余各项（⑤–⑫、T5、T6）均按计划原文构造。

import { SprintStepper } from './dist/scripts/core/sprint-stepper.js';
import { FixedStepRunner, FIXED_DT } from './dist/scripts/core/fixed-timestep.js';
import { FIRST_LEVEL, FIRST_LEVEL_V2 } from './dist/scripts/core/first-level.js';
import { LevelSession, simulateSprint } from './dist/scripts/core/game-state.js';
import { starsForLaunches } from './dist/scripts/core/physics.js';

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
    if (cond) { pass++; console.log(`  PASS ${name}`); }
    else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}
const approx = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

/** 合成平地关卡工厂（默认草地 [0,2000]@60，旗在远处，killY -80） */
function flat(extra = {}) {
    return {
        id: 900, name: 'sweep-v2-stepper', world: 'test', teaching: '',
        start: { x: 120, y: 60 },
        terrains: [{ x0: 0, x1: 2000, top: 60, kind: 'grass' }],
        mechanisms: [], floaters: [], checkpoints: [],
        flag: { x: 5000, y: 240 }, flagRadius: 55,
        killY: -80, parLaunches: 1, sheepHint: 'fluffy',
        ...extra,
    };
}

/** 驱动 stepper 直到分出胜负（或上限），返回最后 outcome 与实例及逐帧轨迹 */
function drive(level, opts, maxSteps = 600) {
    const s = new SprintStepper({
        level, sheep: 'fluffy', wool: 'fluffy',
        dir: opts.dir, power: opts.power, maxTime: opts.maxTime ?? 6,
        startPos: opts.startPos, t0: opts.t0 ?? 0, totalLaunches: opts.totalLaunches ?? 1,
        brokenCrates: opts.brokenCrates, pushedCrates: opts.pushedCrates,
        sharedSprings: opts.sharedSprings, usedShearing: opts.usedShearing,
        pressedPlates: opts.pressedPlates, starCollected: opts.starCollected,
    });
    let out = null;
    const trace = [];
    for (let i = 0; i < maxSteps; i++) {
        out = s.step(FIXED_DT);
        trace.push({ x: s.currentPos.x, y: s.currentPos.y, vx: s.currentVel.x, vy: s.currentVel.y, events: [...s.events] });
        if (out.done) break;
    }
    return { out, stepper: s, trace };
}

/** 注入单步初态（计划 v7 §4 第 ⑩/⑫ 项指定做法：新建 stepper 后直接写私有字段） */
function injectStep(level, pos, vel, extraOpts = {}) {
    const s = new SprintStepper({
        level, sheep: 'fluffy', wool: 'fluffy',
        dir: { x: 1, y: 0 }, power: 0.1, maxTime: 6,
        startPos: { ...level.start }, t0: 0, totalLaunches: 1,
        ...extraOpts,
    });
    s.pos = { ...pos };
    s.vel = { ...vel };
    const out = s.step(FIXED_DT);
    return { out, stepper: s };
}

// power 0.1 平地发射实测停稳点（T1–T4 的定位基准；倒数第二帧 x=484.169）
const X_STOP = 484.4995335099532;

console.log('== ① 多高度跨帧落地（V2 数据，不穿透） ==');
{
    // 注入 pos=(x, top+5)、vel=(0,-100) 自由落体；断言：触到顶面（y===top）且全程不低于顶面。
    // 反弹衰减与最终停稳见本项末尾的新增断言（ChatGPT 阶段 1 审核裁决 ①）。
    const drop = (x, y, steps = 120) => {
        const s = new SprintStepper({
            level: FIRST_LEVEL_V2, sheep: 'fluffy', wool: 'fluffy',
            dir: { x: 1, y: 0 }, power: 0.1, maxTime: 6, startPos: { x, y }, t0: 0, totalLaunches: 1,
        });
        s.pos = { x, y };
        s.vel = { x: 0, y: -100 };
        let minY = Infinity;
        const touched = new Set();
        for (let i = 0; i < steps; i++) {
            const out = s.step(FIXED_DT);
            minY = Math.min(minY, s.currentPos.y);
            touched.add(Math.round(s.currentPos.y * 1e6) / 1e6);
            if (out.done) break;
        }
        return { minY, touched };
    };
    const drops = [
        ['中岛 100', 1670, 105, 100],
        ['高台 220', 1860, 225, 220],
        ['浮岛 A 120', 2540, 125, 120],
        ['浮岛 B 220', 2840, 225, 220],
        ['浮岛 C 120', 2840, 125, 120],
        ['浮岛 D 160', 3050, 165, 160],
    ];
    for (const [name, x, y, top] of drops) {
        const { minY, touched } = drop(x, y);
        check(`${name} 落到顶面`, touched.has(top) && minY >= top - 1e-9, `minY=${minY.toFixed(2)}`);
    }
    // 高速下落：不穿透——全程 y 不低于顶面，且确实触到顶面
    for (const [name, x, y, top] of [['中岛 100 高速', 1670, 300, 100], ['浮岛 B 220 高速', 2840, 400, 220]]) {
        const s = new SprintStepper({
            level: FIRST_LEVEL_V2, sheep: 'fluffy', wool: 'fluffy',
            dir: { x: 1, y: 0 }, power: 0.1, maxTime: 6, startPos: { x, y }, t0: 0, totalLaunches: 1,
        });
        s.pos = { x, y };
        s.vel = { x: 0, y: -600 };
        let minY = Infinity;
        let touched = false;
        for (let i = 0; i < 600; i++) {
            const out = s.step(FIXED_DT);
            minY = Math.min(minY, s.currentPos.y);
            if (approx(s.currentPos.y, top, 1e-9)) touched = true;
            if (out.done) break;
        }
        check(`${name} 不穿透`, minY >= top - 1e-9 && touched, `minY=${minY.toFixed(2)} touched=${touched}`);
    }
    // 反弹衰减与最终停稳（ChatGPT 阶段 1 审核裁决 ①，2026-12-05：修弹跳 airborne
    // 加 vel.y > 0 后追加）：低速下落逐次衰减、47 步内停稳；高速下落 6 秒内冲击
    // 逐次衰减，放宽 maxTime 到 30 秒后最终停稳（高速下落 6 秒不够耗散，不是不衰减）。
    {
        const settle = (x, y, vy, maxTime = 6) => {
            const s = new SprintStepper({
                level: FIRST_LEVEL_V2, sheep: 'fluffy', wool: 'fluffy',
                dir: { x: 1, y: 0 }, power: 0.1, maxTime, startPos: { x, y }, t0: 0, totalLaunches: 1,
            });
            s.pos = { x, y };
            s.vel = { x: 0, y: vy };
            const impacts = [];
            let out = null;
            for (let i = 0; i < maxTime * 60 + 10; i++) {
                out = s.step(FIXED_DT);
                if (out.landImpact > 0) impacts.push(out.landImpact);
                if (out.done) break;
            }
            return { impacts, out, stepper: s };
        };
        const dec = (arr) => arr.length >= 2 && arr.every((v, i) => i === 0 || v < arr[i - 1]);
        const r = settle(1670, 105, -100);
        check('中岛低速下落反弹冲击逐次衰减', dec(r.impacts), `impacts=${JSON.stringify(r.impacts.map((v) => Math.round(v * 10) / 10))}`);
        check('中岛低速下落最终停稳（too-weak，非超时）', r.out.result.kind === 'lose' && r.out.result.reason === 'too-weak' && r.out.time < 6,
            `result=${JSON.stringify(r.out.result)} time=${r.out.time.toFixed(2)}`);
        check('中岛低速下落停稳点在顶面、速度归零', approx(r.stepper.currentPos.y, 100, 1e-9) && approx(r.stepper.currentVel.x, 0, 1e-9) && approx(r.stepper.currentVel.y, 0, 1e-9),
            `pos=(${r.stepper.currentPos.x.toFixed(1)},${r.stepper.currentPos.y.toFixed(1)}) vel=(${r.stepper.currentVel.x.toFixed(2)},${r.stepper.currentVel.y.toFixed(2)})`);
        for (const [name, x, y, top] of [['中岛高速', 1670, 300, 100], ['浮岛 B 高速', 2840, 400, 220]]) {
            const h = settle(x, y, -600);
            check(`${name} 6 秒内反弹冲击逐次衰减`, dec(h.impacts), `impacts=${JSON.stringify(h.impacts.map(Math.round))}`);
            const h30 = settle(x, y, -600, 30);
            check(`${name} 放宽 maxTime 到 30 秒后最终停稳`, h30.out.result.kind === 'lose' && h30.out.result.reason === 'too-weak' && approx(h30.stepper.currentPos.y, top, 1e-9),
                `result=${JSON.stringify(h30.out.result)} y=${h30.stepper.currentPos.y.toFixed(1)}`);
        }
    }
}

console.log('== ② 地形边缘落地（交点在段内才算落地） ==');
{
    const cases = [
        ['中岛左缘 1600 落', 1600, 105, 100],
        ['中岛左缘外 1599 落地 60', 1599, 105, 60],
        ['高台左缘 1740 落', 1740, 225, 220],
        ['高台左缘外 1739 落中岛 100', 1739, 225, 100],
    ];
    // 注入 vel=(0,-100) 自由落体，跑 120 步；断言触到预期顶面且全程不低于它。
    // "落在段外"的两项以"最低点到达更低的顶面"证明未落上段。最终停稳见本项末尾新增断言。
    const drop = (x, y, steps = 120) => {
        const s = new SprintStepper({
            level: FIRST_LEVEL_V2, sheep: 'fluffy', wool: 'fluffy',
            dir: { x: 1, y: 0 }, power: 0.1, maxTime: 6, startPos: { x, y }, t0: 0, totalLaunches: 1,
        });
        s.pos = { x, y };
        s.vel = { x: 0, y: -100 };
        let minY = Infinity;
        const touched = new Set();
        for (let i = 0; i < steps; i++) {
            const out = s.step(FIXED_DT);
            minY = Math.min(minY, s.currentPos.y);
            touched.add(Math.round(s.currentPos.y * 1e6) / 1e6);
            if (out.done) break;
        }
        return { minY, touched };
    };
    for (const [name, x, y, top] of cases) {
        const { minY, touched } = drop(x, y);
        check(name, touched.has(top) && minY >= top - 1e-9, `minY=${minY.toFixed(2)}`);
    }
    // 最终停稳（ChatGPT 阶段 1 审核裁决 ①）：四组边缘下落跑到分出胜负，全部 too-weak、
    // 落点即预期顶面（段外两组落在更低的顶面：1599→60、1739→100），反弹冲击逐次衰减。
    {
        const settle = (x, y) => {
            const s = new SprintStepper({
                level: FIRST_LEVEL_V2, sheep: 'fluffy', wool: 'fluffy',
                dir: { x: 1, y: 0 }, power: 0.1, maxTime: 6, startPos: { x, y }, t0: 0, totalLaunches: 1,
            });
            s.pos = { x, y };
            s.vel = { x: 0, y: -100 };
            const impacts = [];
            let out = null;
            for (let i = 0; i < 600; i++) {
                out = s.step(FIXED_DT);
                if (out.landImpact > 0) impacts.push(out.landImpact);
                if (out.done) break;
            }
            return { impacts, out, stepper: s };
        };
        const dec = (arr) => arr.length >= 2 && arr.every((v, i) => i === 0 || v < arr[i - 1]);
        for (const [name, x, y, top] of cases) {
            const r = settle(x, y);
            check(`${name}最终停稳（too-weak，落点=顶面 ${top}）`, r.out.result.kind === 'lose' && r.out.result.reason === 'too-weak' && approx(r.stepper.currentPos.y, top, 1e-9),
                `result=${JSON.stringify(r.out.result)} y=${r.stepper.currentPos.y.toFixed(1)}`);
            check(`${name}反弹冲击逐次衰减`, dec(r.impacts), `n=${r.impacts.length} first=${Math.round(r.impacts[0])} last=${Math.round(r.impacts[r.impacts.length - 1])}`);
        }
    }
}

console.log('== ③ 滑行停稳（弱发射判 too-weak，不判超时） ==');
{
    const { out } = drive(flat(), { dir: { x: 1, y: 0 }, power: 0.1 });
    check('平地弱发射停稳', out.result.kind === 'lose' && out.result.reason === 'too-weak', JSON.stringify(out.result));
    check('停稳耗时 < maxTime 6 秒', out.time < 6, `time=${out.time.toFixed(3)}`);
    check('停稳点 x≈484.5', approx(out.pos.x, X_STOP, 1e-6), `x=${out.pos.x}`);
}

console.log('== ④ 第二次发射从第一次停稳位置开始 ==');
{
    const session = new LevelSession(flat(), 'fluffy');
    const sim1 = session.sprint({ x: 1, y: 0 }, 0.1);
    check('第一发 too-weak', sim1.result.kind === 'lose' && sim1.result.reason === 'too-weak', JSON.stringify(sim1.result));
    check('停稳后 currentPos = 停稳点', approx(session.currentPos.x, sim1.endPos.x, 1e-9) && approx(session.currentPos.y, sim1.endPos.y, 1e-9),
        `currentPos=(${session.currentPos.x.toFixed(2)},${session.currentPos.y.toFixed(2)}) endPos=(${sim1.endPos.x.toFixed(2)},${sim1.endPos.y.toFixed(2)})`);
    const sim2 = session.sprint({ x: 1, y: 0 }, 0.1);
    check('第二发起点 = 第一发停稳点', approx(sim2.trail[0].x, sim1.endPos.x, 1e-9) && approx(sim2.trail[0].y, sim1.endPos.y, 1e-9),
        `trail[0]=(${sim2.trail[0].x.toFixed(2)},${sim2.trail[0].y.toFixed(2)})`);
    check('第二发滚得更远', sim2.endPos.x > sim1.endPos.x, `end1=${sim1.endPos.x.toFixed(1)} end2=${sim2.endPos.x.toFixed(1)}`);
}

console.log('== ⑤ 木箱跨发射仍碎 ==');
{
    const session = new LevelSession(FIRST_LEVEL, 'fluffy');
    const sim1 = session.sprint({ x: 1, y: 0 }, 0.5);
    check('第一发赢且撞碎 450 木箱', sim1.result.kind === 'win' && sim1.events.includes('crate-break:450'),
        `result=${JSON.stringify(sim1.result)} events=${JSON.stringify(sim1.events)}`);
    const sim2 = session.sprint({ x: 1, y: 0 }, 0.5);
    check('第二发仍赢', sim2.result.kind === 'win', JSON.stringify(sim2.result));
    check('第二发经过不再触发 crate-break:450', !sim2.events.includes('crate-break:450'),
        `events=${JSON.stringify(sim2.events)}`);
}

console.log('== ⑥ 弹簧重武装分流 ==');
{
    // 单发：平地 + 弹簧 (600,40) 80°/700 + 石柱 (950,60)，power 0.5
    const springLevel = (springRearm) => flat({
        springRearm,
        mechanisms: [
            { kind: 'spring', x: 600, y: 40, angleDeg: 80, power: 700 },
            { kind: 'stone', x: 950, y: 60 },
        ],
    });
    const countSpring = (events) => events.filter((e) => e.startsWith('spring:')).length;
    const oldRun = drive(springLevel(false), { dir: { x: 1, y: 0 }, power: 0.5, sharedSprings: new Set() });
    check('旧关路径一发内只 1 次 spring:', countSpring(oldRun.stepper.events) === 1,
        `events=${JSON.stringify(oldRun.stepper.events)}`);
    const v2Run = drive(springLevel(true), { dir: { x: 1, y: 0 }, power: 0.5, sharedSprings: new Set() });
    check('V2 路径一发内 2 次 spring:', countSpring(v2Run.stepper.events) === 2,
        `events=${JSON.stringify(v2Run.stepper.events)}`);
    // 两次触发之间羊离弹簧的最远距离 > 90（轨迹断言：确实离场后再返回）
    {
        const tr = v2Run.trace;
        const idx1 = tr.findIndex((f) => f.events.some((e) => e.startsWith('spring:')));
        const idx2 = tr.findIndex((f, i) => i > idx1 && f.events.filter((e) => e.startsWith('spring:')).length > 1);
        let maxDist = 0;
        if (idx1 >= 0 && idx2 > idx1) {
            for (let i = idx1; i <= idx2; i++) {
                maxDist = Math.max(maxDist, Math.hypot(tr[i].x - 600, tr[i].y - 40));
            }
        }
        check('两次触发之间离弹簧最远 > 90', maxDist > 90, `maxDist=${maxDist.toFixed(1)} idx1=${idx1} idx2=${idx2}`);
    }
    // 跨发共享 Set：小弹簧关卡（弹簧 (490,40) 90°/40；全功率弹簧会把羊抛到 >90 外，
    // 第一发结束时 Set 已被清空，故跨发部分用小弹簧使羊触发后停在弹簧附近）
    const crossLevel = flat({
        springRearm: true,
        mechanisms: [{ kind: 'spring', x: 490, y: 40, angleDeg: 90, power: 40 }],
    });
    const shared = new Set();
    const l1 = drive(crossLevel, { dir: { x: 1, y: 0 }, power: 0.1, sharedSprings: shared });
    check('跨发第一发触发 1 次', countSpring(l1.stepper.events) === 1, `events=${JSON.stringify(l1.stepper.events)}`);
    check('第一发结束时弹簧仍在共享 Set 里', shared.has(0), `shared=${JSON.stringify([...shared])}`);
    const l2near = drive(crossLevel, { dir: { x: -1, y: 0 }, power: 0.1, startPos: { x: 500, y: 60 }, sharedSprings: shared });
    check('第二发从弹簧附近（<90）朝弹簧出发 0 次', countSpring(l2near.stepper.events) === 0,
        `events=${JSON.stringify(l2near.stepper.events)}`);
    const l2far = drive(crossLevel, { dir: { x: -1, y: 0 }, power: 0.1, startPos: { x: 700, y: 60 }, sharedSprings: shared });
    check('对照：第二发从 >90 外朝弹簧出发 1 次', countSpring(l2far.stepper.events) === 1,
        `events=${JSON.stringify(l2far.stepper.events)}`);
}

console.log('== ⑦ 边界 ==');
{
    const v2a = injectStep(FIRST_LEVEL_V2, { x: 1000, y: 60 }, { x: 0, y: 0 });
    check('V2 x=1000 处不判负', v2a.out.result.kind === 'lose' && v2a.out.result.reason === 'too-weak', JSON.stringify(v2a.out.result));
    const v2b = injectStep(FIRST_LEVEL_V2, { x: 4001, y: 60 }, { x: 0, y: 0 });
    check('V2 x>4000 判 fell', v2b.out.result.kind === 'lose' && v2b.out.result.reason === 'fell', JSON.stringify(v2b.out.result));
    const oldA = injectStep(FIRST_LEVEL, { x: 1001, y: 60 }, { x: 0, y: 0 });
    check('旧关 x>1000 仍判 fell', oldA.out.result.kind === 'lose' && oldA.out.result.reason === 'fell', JSON.stringify(oldA.out.result));
    const oldB = injectStep(FIRST_LEVEL, { x: 1000, y: 60 }, { x: 0, y: 0 });
    check('旧关 x=1000 恰在边界上不判 fell', oldB.out.result.kind === 'running', JSON.stringify(oldB.out.result));
}

console.log('== ⑧ 评星按 par ==');
{
    check('V2 par=9：9 次三星', starsForLaunches(9, 9) === 3);
    check('V2 par=9：10 次二星', starsForLaunches(10, 9) === 2);
    check('V2 par=9：11 次一星', starsForLaunches(11, 9) === 1);
    check('旧关 par 缺省 1：1 次三星', starsForLaunches(1) === 3);
    check('旧关 par 缺省 1：2 次二星', starsForLaunches(2) === 2);
    check('旧关 par 缺省 1：3 次一星', starsForLaunches(3) === 1);
    const session = new LevelSession(FIRST_LEVEL, 'fluffy');
    const lose1 = session.sprint({ x: 1, y: 0 }, 0.05);
    check('第一发 0.05 输', lose1.result.kind === 'lose', JSON.stringify(lose1.result));
    const win2 = session.sprint({ x: 1, y: 0 }, 0.5);
    check('第二发 0.5 赢得 2 星', win2.result.kind === 'win' && win2.result.stars === 2, JSON.stringify(win2.result));
    const session1 = new LevelSession(FIRST_LEVEL, 'fluffy');
    const win1 = session1.sprint({ x: 1, y: 0 }, 0.5);
    check('第一发就赢得 3 星', win1.result.kind === 'win' && win1.result.stars === 3, JSON.stringify(win1.result));
}

console.log('== ⑨ FixedStepRunner 低帧率审计（冰面平地关卡，5 秒内不出现 done） ==');
{
    const iceLevel = flat({
        width: 3000,
        terrains: [{ x0: 0, x1: 3000, top: 60, kind: 'ice' }],
    });
    const makeRunner = () => {
        const stepper = new SprintStepper({
            level: iceLevel, sheep: 'fluffy', wool: 'fluffy',
            dir: { x: 1, y: 0 }, power: 0.1, maxTime: 6,
            startPos: { x: 120, y: 60 }, t0: 0, totalLaunches: 1,
        });
        return { stepper, runner: new FixedStepRunner(stepper) };
    };
    // 10 FPS：frame(0.1) 连跑 60 帧
    {
        const { stepper, runner } = makeRunner();
        let allPendingZero = true;
        for (let i = 0; i < 60; i++) {
            runner.frame(0.1);
            if (runner.pendingTime !== 0) allPendingZero = false;
        }
        check('10 FPS totalSimulated===5.0', approx(runner.totalSimulated, 5.0), `=${runner.totalSimulated}`);
        check('10 FPS totalDiscarded===1.0', approx(runner.totalDiscarded, 1.0), `=${runner.totalDiscarded}`);
        check('10 FPS stepper.currentTime===totalSimulated', approx(stepper.currentTime, runner.totalSimulated), `=${stepper.currentTime}`);
        check('10 FPS 每帧 pendingTime===0', allPendingZero);
        check('10 FPS 60 帧内未 done', !stepper.isFinished);
        var pos10 = stepper.currentPos.x;
    }
    // 10 FPS 落点对照：60 FPS 跑 300 帧（同为 5.0 有效模拟秒）
    {
        const { stepper, runner } = makeRunner();
        for (let i = 0; i < 300; i++) runner.frame(1 / 60);
        check('10 FPS vs 60 FPS 落点差 ≤ 1', Math.abs(stepper.currentPos.x - pos10) <= 1,
            `10fps=${pos10.toFixed(3)} 60fps=${stepper.currentPos.x.toFixed(3)}`);
    }
    // 20 FPS：frame(0.05) 连跑 60 帧
    {
        const { stepper, runner } = makeRunner();
        let allPendingZero = true;
        for (let i = 0; i < 60; i++) {
            runner.frame(0.05);
            // 0.05 在二进制浮点里不是 3×(1/60) 的精确值，余量实测 6.94e-18；
            // 计划写 pendingTime===0，本测试用该项其余断言同口径的 1e-9 容差。
            if (Math.abs(runner.pendingTime) > 1e-9) allPendingZero = false;
        }
        check('20 FPS totalSimulated===3.0', approx(runner.totalSimulated, 3.0), `=${runner.totalSimulated}`);
        check('20 FPS totalDiscarded===0', approx(runner.totalDiscarded, 0), `=${runner.totalDiscarded}`);
        check('20 FPS 每帧 pendingTime===0', allPendingZero);
        var pos20 = stepper.currentPos.x;
    }
    // 20 FPS 落点对照：60 FPS 跑 180 帧（同为 3.0 有效模拟秒）
    {
        const { stepper, runner } = makeRunner();
        for (let i = 0; i < 180; i++) runner.frame(1 / 60);
        check('20 FPS vs 60 FPS 落点差 ≤ 1', Math.abs(stepper.currentPos.x - pos20) <= 1,
            `20fps=${pos20.toFixed(3)} 60fps=${stepper.currentPos.x.toFixed(3)}`);
    }
    // pendingTime：dt=0.03 连跑 10 帧
    {
        const { stepper, runner } = makeRunner();
        let anyPositive = false;
        let allInRange = true;
        for (let i = 0; i < 10; i++) {
            runner.frame(0.03);
            const p = runner.pendingTime;
            if (p > 0) anyPositive = true;
            if (!(p >= 0 && p < FIXED_DT)) allInRange = false;
        }
        check('dt=0.03 每帧 0<=pendingTime<FIXED_DT', allInRange);
        check('dt=0.03 至少一帧 pendingTime>0', anyPositive);
        check('dt=0.03 totalSimulated===stepper.currentTime', approx(runner.totalSimulated, stepper.currentTime),
            `sim=${runner.totalSimulated} cur=${stepper.currentTime}`);
    }
}

console.log('== ⑩ 同帧多事件 T1–T6 ==');
{
    // T1–T4 用等价测试构造（弱发射后水平滑行停稳），未验证原计划的抛物线落地场景
    // （见文件头注释；ChatGPT 阶段 1 审核裁决 ② 已接受）。以下全部用真实 SprintStepper
    // 跑出，断言同帧事件与最终结果优先级。
    // T1：检查点 (484.3,60)——停稳帧首次满足（上一帧 484.169 < 484.3，停稳帧 484.500 ≥ 484.3）
    const t1 = drive(flat({ checkpoints: [{ x: 484.3, y: 60, groundId: 'g1' }] }), { dir: { x: 1, y: 0 }, power: 0.1 });
    check('T1 停稳+检查点同帧 too-weak', t1.out.result.kind === 'lose' && t1.out.result.reason === 'too-weak', JSON.stringify(t1.out.result));
    check('T1 reachedCheckpoint===0', t1.out.reachedCheckpoint === 0, `=${t1.out.reachedCheckpoint}`);
    check('T1 events 含 checkpoint:0', t1.stepper.events.includes('checkpoint:0'), JSON.stringify(t1.stepper.events));
    // T1 对照：检查点在停稳点后 100 单位，羊停在其前，永不触发
    const t1c = drive(flat({ checkpoints: [{ x: X_STOP + 100, y: 60, groundId: 'g1' }] }), { dir: { x: 1, y: 0 }, power: 0.1 });
    check('T1 对照：检查点在停稳点后 100 不触发', t1c.out.reachedCheckpoint === -1 && !t1c.stepper.events.some((e) => e.startsWith('checkpoint')),
        `reached=${t1c.out.reachedCheckpoint} events=${JSON.stringify(t1c.stepper.events)}`);
    // T2：星星 (489.5,60) r5.2——停稳帧位移段距星心 5.0 < 5.2，上一帧 5.33 > 5.2
    const t2 = drive(flat({ star: { x: 489.5, y: 60, radius: 5.2 } }), { dir: { x: 1, y: 0 }, power: 0.1 });
    check('T2 停稳+星星同帧 too-weak', t2.out.result.kind === 'lose' && t2.out.result.reason === 'too-weak', JSON.stringify(t2.out.result));
    check('T2 events 含 star', t2.stepper.events.includes('star'), JSON.stringify(t2.stepper.events));
    // T2 对照：星星在停稳点后 100 单位外
    const t2c = drive(flat({ star: { x: X_STOP + 100, y: 60, radius: 5.2 } }), { dir: { x: 1, y: 0 }, power: 0.1 });
    check('T2 对照：星星在停稳点后 100 不触发', !t2c.stepper.events.includes('star'), JSON.stringify(t2c.stepper.events));
    // T3：旗 (539.4,60) r55——停稳帧旗心距 54.9 ≤ 55，上一帧 55.23 > 55
    const t3 = drive(flat({ flag: { x: 539.4, y: 60 }, flagRadius: 55 }), { dir: { x: 1, y: 0 }, power: 0.1 });
    check('T3 停稳+终点同帧判赢（不是 too-weak）', t3.out.result.kind === 'win', JSON.stringify(t3.out.result));
    check('T3 星数 3（totalLaunches=1，par=1）', t3.out.result.kind === 'win' && t3.out.result.stars === 3, JSON.stringify(t3.out.result));
    // T4：检查点 + 星星 + 旗三者同帧
    const t4 = drive(flat({
        checkpoints: [{ x: 484.3, y: 60, groundId: 'g1' }],
        star: { x: 489.5, y: 60, radius: 5.2 },
        flag: { x: 539.4, y: 60 }, flagRadius: 55,
    }), { dir: { x: 1, y: 0 }, power: 0.1 });
    check('T4 三者同帧判赢', t4.out.result.kind === 'win', JSON.stringify(t4.out.result));
    check('T4 reachedCheckpoint===0', t4.out.reachedCheckpoint === 0, `=${t4.out.reachedCheckpoint}`);
    check('T4 events 同时含 checkpoint:0 与 star', t4.stepper.events.includes('checkpoint:0') && t4.stepper.events.includes('star'),
        JSON.stringify(t4.stepper.events));
    // T4 变体：旗移走 → too-weak，但检查点与星星仍在
    const t4b = drive(flat({
        checkpoints: [{ x: 484.3, y: 60, groundId: 'g1' }],
        star: { x: 489.5, y: 60, radius: 5.2 },
    }), { dir: { x: 1, y: 0 }, power: 0.1 });
    check('T4 变体（无旗）too-weak', t4b.out.result.kind === 'lose' && t4b.out.result.reason === 'too-weak', JSON.stringify(t4b.out.result));
    check('T4 变体 reachedCheckpoint===0 且有 star', t4b.out.reachedCheckpoint === 0 && t4b.stepper.events.includes('star'),
        `reached=${t4b.out.reachedCheckpoint} events=${JSON.stringify(t4b.stepper.events)}`);
    // T5：星星 + fell 同帧（水平越界；星星在越界前最后一段位移上）
    const t5Level = flat({ width: 1000, terrains: [{ x0: 0, x1: 1100, top: 60, kind: 'grass' }], star: { x: 1040, y: 60, radius: 60 } });
    const t5 = injectStep(t5Level, { x: 1035, y: 60 }, { x: 600, y: 0 });
    check('T5 星星+fell 同帧判 fell', t5.out.result.kind === 'lose' && t5.out.result.reason === 'fell', JSON.stringify(t5.out.result));
    check('T5 events 含 star（不因 fell 被吞）', t5.out.events.includes('star'), JSON.stringify(t5.out.events));
    // T6：检查点 + 星星 + fell 同帧（水平越界构造，计划 v6/v7 原文）
    const t6Level = {
        id: 900, name: 'T6 合成关', world: 'test', teaching: '',
        start: { x: 120, y: 60 },
        flag: { x: 5000, y: 240 }, flagRadius: 55,
        terrains: [{ kind: 'grass', x0: 0, x1: 1100, top: 60 }],
        mechanisms: [], floaters: [], killY: -80, parLaunches: 1,
        width: 1000,
        checkpoints: [{ x: 1039, y: 60, groundId: 'edge' }],
        star: { x: 1045, y: 100, radius: 60 },
    };
    const t6 = injectStep(t6Level, { x: 1038.5, y: 60 }, { x: 600, y: 0 });
    check('T6 最终结果唯一 fell', t6.out.result.kind === 'lose' && t6.out.result.reason === 'fell', JSON.stringify(t6.out.result));
    check('T6 events 同时含 checkpoint:0 与 star（checkpoint 在前）',
        t6.out.events.includes('checkpoint:0') && t6.out.events.includes('star')
        && t6.out.events.indexOf('checkpoint:0') < t6.out.events.indexOf('star'),
        JSON.stringify(t6.out.events));
    check('T6 reachedCheckpoint===0', t6.out.reachedCheckpoint === 0, `=${t6.out.reachedCheckpoint}`);
    check('T6 pos.x>1040 且 |pos.y-60|<1（水平越界）', t6.out.pos.x > 1040 && Math.abs(t6.out.pos.y - 60) < 1,
        `pos=(${t6.out.pos.x.toFixed(2)},${t6.out.pos.y.toFixed(2)})`);
    // T6 对照 A：缺检查点（x 改 2000）
    const t6aLevel = { ...t6Level, checkpoints: [{ x: 2000, y: 60, groundId: 'edge' }] };
    const t6a = injectStep(t6aLevel, { x: 1038.5, y: 60 }, { x: 600, y: 0 });
    check('T6 对照 A：无检查点，有 star，仍 fell', t6a.out.result.reason === 'fell' && t6a.out.events.includes('star') && !t6a.out.events.some((e) => e.startsWith('checkpoint')),
        JSON.stringify(t6a.out.events));
    // T6 对照 B：缺星星（星星移至 (900,60)）
    const t6bLevel = { ...t6Level, star: { x: 900, y: 60, radius: 60 } };
    const t6b = injectStep(t6bLevel, { x: 1038.5, y: 60 }, { x: 600, y: 0 });
    check('T6 对照 B：有检查点，无 star，仍 fell', t6b.out.result.reason === 'fell' && t6b.out.events.includes('checkpoint:0') && !t6b.out.events.includes('star'),
        JSON.stringify(t6b.out.events));
    // T6 对照 C：未越界（vel 改 (60,0)）
    const t6c = injectStep(t6Level, { x: 1038.5, y: 60 }, { x: 60, y: 0 });
    check('T6 对照 C：两事件都在但未越界，result running', t6c.out.result.kind === 'running'
        && t6c.out.events.includes('checkpoint:0') && t6c.out.events.includes('star'),
        `result=${JSON.stringify(t6c.out.result)} events=${JSON.stringify(t6c.out.events)}`);
}

console.log('== ⑪ done 帧内停止 ==');
{
    const level = flat();
    const make = () => {
        const stepper = new SprintStepper({
            level, sheep: 'fluffy', wool: 'fluffy',
            dir: { x: 1, y: 0 }, power: 0.5, maxTime: 2 / 60,
            startPos: { x: 120, y: 60 }, t0: 0, totalLaunches: 1,
        });
        return { stepper, runner: new FixedStepRunner(stepper) };
    };
    const { stepper, runner } = make();
    const outs = runner.frame(0.1);
    check('一帧跑 5 步只返回 2 个结果', outs.length === 2, `length=${outs.length}`);
    check('第 2 个结果 done', outs[1] && outs[1].done === true);
    check('totalSimulated===2/60', approx(runner.totalSimulated, 2 / 60), `=${runner.totalSimulated}`);
    check('totalSimulated===stepper.currentTime', approx(runner.totalSimulated, stepper.currentTime), `cur=${stepper.currentTime}`);
    check('终止后 pendingTime===0', runner.pendingTime === 0, `=${runner.pendingTime}`);
    check('totalDiscarded===0.1-2/60', approx(runner.totalDiscarded, 0.1 - 2 / 60), `=${runner.totalDiscarded}`);
    check('outs 里无 done 之后的事件', outs.flatMap((o) => o.events).length === 0, JSON.stringify(outs.flatMap((o) => o.events)));
    const outs2 = runner.frame(0.1);
    check('再调 frame(0.1) 返回 []', outs2.length === 0, `length=${outs2.length}`);
    check('totalSimulated 不变', approx(runner.totalSimulated, 2 / 60), `=${runner.totalSimulated}`);
    // 对照：同一发射用 frame(1/60) 逐帧跑
    const c = make();
    const cOuts = [];
    for (let i = 0; i < 10; i++) {
        const o = c.runner.frame(1 / 60);
        cOuts.push(...o);
        if (o.some((x) => x.done)) break;
    }
    check('对照：逐帧跑 totalSimulated 相同', approx(c.runner.totalSimulated, 2 / 60), `=${c.runner.totalSimulated}`);
    check('对照：事件序列相同（均为空）',
        JSON.stringify(cOuts.flatMap((o) => o.events)) === JSON.stringify(outs.flatMap((o) => o.events)));
}

console.log('== ⑫ 浮岛检查点 C 激活条件（V2 数据） ==');
{
    // 落在 D 左半部分激活（x=3000 < 3050，仍激活）
    const cLeft = injectStep(FIRST_LEVEL_V2, { x: 3000, y: 161 }, { x: 0, y: -100 });
    check('C 左半部分 (3000,160) 激活', cLeft.out.events.includes('checkpoint:2') && cLeft.out.reachedCheckpoint === 2,
        `events=${JSON.stringify(cLeft.out.events)} reached=${cLeft.out.reachedCheckpoint}`);
    // 落在 D 右半部分激活
    const cRight = injectStep(FIRST_LEVEL_V2, { x: 3100, y: 161 }, { x: 0, y: -100 });
    check('C 右半部分 (3100,160) 激活', cRight.out.events.includes('checkpoint:2') && cRight.out.reachedCheckpoint === 2,
        `events=${JSON.stringify(cRight.out.events)} reached=${cRight.out.reachedCheckpoint}`);
    // 同高度但不在 D 上不激活
    const sameHeightLevel = flat({
        terrains: [{ x0: 0, x1: 2000, top: 160, kind: 'grass' }],
        checkpoints: [{ x: 1000, y: 160, groundId: 'floater-1000' }],
        floaters: [{ x: 1000, y: 160, width: 140, amp: 0, period: 3 }],
        flag: { x: 5000, y: 240 },
    });
    const cSame = injectStep(sameHeightLevel, { x: 1200, y: 160 }, { x: 0, y: 0 });
    check('同高度但不在配对浮岛上不激活', !cSame.out.events.some((e) => e.startsWith('checkpoint')) && cSame.out.reachedCheckpoint === -1,
        `events=${JSON.stringify(cSame.out.events)} reached=${cSame.out.reachedCheckpoint}`);
    // 空中经过不激活
    const cAir = injectStep(FIRST_LEVEL_V2, { x: 3050, y: 200 }, { x: 600, y: 0 });
    check('空中经过 D 正上方不激活', !cAir.out.events.includes('checkpoint:2') && cAir.out.reachedCheckpoint === -1,
        `events=${JSON.stringify(cAir.out.events)} reached=${cAir.out.reachedCheckpoint}`);
}

console.log(`\n结果：${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
