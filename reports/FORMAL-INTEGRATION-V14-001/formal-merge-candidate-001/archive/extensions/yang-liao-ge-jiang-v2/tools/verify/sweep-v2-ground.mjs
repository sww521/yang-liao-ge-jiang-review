// P1 步骤 2 地面接口扫测（v8 G.5 + v1.2 跨帧落地检测）。
// 跑法：先 tsc -p tsconfig.json（输出到 tools/verify/dist），再 node tools/verify/sweep-v2-ground.mjs
// 扫的是 level-ground.ts 的纯函数（groundBelow / floaterX / landingTop），不是 Cocos 编辑器运行。
//
// 测试关按 v8 区域二 + 区域三浮岛取数：
//   基线地面 [0,1600] 顶 60；中岛 [1600,1740] 顶 100；高台 [1740,1980] 顶 220（薄板）；
//   高台下方地面 [1740,1980] 顶 60；远端地面 [2000,2400] 顶 60；缺口 [1980,2000] 是沟壑；
//   浮岛 A (2540,120) 静止；浮岛 B (2840,220) 宽 160、振幅 80、周期 3 秒。

import { groundBelow, floaterX, landingTop } from './dist/scripts/core/level-ground.js';

function close(a, b, tol) { return Math.abs(a - b) <= tol; }

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
    if (cond) { pass++; console.log(`  PASS ${name}`); }
    else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}

const TEST_LEVEL = {
    id: 999,
    name: 'P1 步骤 2 测试关',
    world: 'test',
    teaching: '',
    start: { x: 120, y: 60 },
    flag: { x: 3760, y: 240 },
    flagRadius: 55,
    terrains: [
        { kind: 'grass', x0: 0, x1: 1600, top: 60 },
        { kind: 'grass', x0: 1600, x1: 1740, top: 100 },
        { kind: 'grass', x0: 1740, x1: 1980, top: 220 },
        { kind: 'grass', x0: 1740, x1: 1980, top: 60 },
        { kind: 'grass', x0: 2000, x1: 2400, top: 60 },
        { kind: 'grass', x0: 3100, x1: 3200 }, // 无 top 字段，缺省 60
    ],
    mechanisms: [],
    killY: -80,
    parLaunches: 9,
    width: 3960,
    floaters: [
        { x: 2540, y: 120, width: 160, amp: 0, period: 3 },   // 浮岛 A（静止）
        { x: 2840, y: 220, width: 160, amp: 80, period: 3 }, // 浮岛 B（移动）
    ],
};
const FLOATER_A = TEST_LEVEL.floaters[0];
const FLOATER_B = TEST_LEVEL.floaters[1];
// 无 floaters 字段的旧关卡数据（v8 C7：缺省 []，不破坏旧 10 关）
const NO_FLOATER_LEVEL = { ...TEST_LEVEL };
delete NO_FLOATER_LEVEL.floaters;

console.log('== floaterX：浮岛中心是 levelTime 的纯函数 ==');
check('浮岛 B t=0 中心 2840', close(floaterX(FLOATER_B, 0), 2840, 1e-9), `得 ${floaterX(FLOATER_B, 0)}`);
check('浮岛 B t=0.75（1/4 周期）中心 2920（+80）', close(floaterX(FLOATER_B, 0.75), 2920, 1e-9), `得 ${floaterX(FLOATER_B, 0.75)}`);
check('浮岛 B t=1.5（1/2 周期）中心回到 2840', close(floaterX(FLOATER_B, 1.5), 2840, 1e-9), `得 ${floaterX(FLOATER_B, 1.5)}`);
check('浮岛 B t=2.25（3/4 周期）中心 2760（-80）', close(floaterX(FLOATER_B, 2.25), 2760, 1e-9), `得 ${floaterX(FLOATER_B, 2.25)}`);
check('浮岛 B t=3（整周期）中心回到 2840', close(floaterX(FLOATER_B, 3), 2840, 1e-9), `得 ${floaterX(FLOATER_B, 3)}`);
check('浮岛 A（amp=0）任意时刻中心恒为 2540', close(floaterX(FLOATER_A, 5), 2540, 1e-9), `得 ${floaterX(FLOATER_A, 5)}`);

console.log('== groundBelow：静态地形 ==');
check('基线地面 x=500、y=100 → 60', groundBelow(TEST_LEVEL, 500, 100, 0) === 60, `得 ${groundBelow(TEST_LEVEL, 500, 100, 0)}`);
check('中岛 x=1670、y=150 → 100（取最高顶面）', groundBelow(TEST_LEVEL, 1670, 150, 0) === 100, `得 ${groundBelow(TEST_LEVEL, 1670, 150, 0)}`);
check('高台 x=1800、y=250 → 220（取最高顶面）', groundBelow(TEST_LEVEL, 1800, 250, 0) === 220, `得 ${groundBelow(TEST_LEVEL, 1800, 250, 0)}`);
check('高台下方 x=1800、y=150 → 60（顶 220 高于 y，不算"下方"）', groundBelow(TEST_LEVEL, 1800, 150, 0) === 60, `得 ${groundBelow(TEST_LEVEL, 1800, 150, 0)}`);
check('沟壑 x=1990、y=100 → null（无地面）', groundBelow(TEST_LEVEL, 1990, 100, 0) === null, `得 ${groundBelow(TEST_LEVEL, 1990, 100, 0)}`);
check('y=50 低于所有顶面 → null', groundBelow(TEST_LEVEL, 500, 50, 0) === null, `得 ${groundBelow(TEST_LEVEL, 500, 50, 0)}`);
check('无 top 字段的地形缺省 60：x=3150、y=100 → 60', groundBelow(TEST_LEVEL, 3150, 100, 0) === 60, `得 ${groundBelow(TEST_LEVEL, 3150, 100, 0)}`);
check('无 floaters 字段的旧关卡不报错：x=500、y=100 → 60', groundBelow(NO_FLOATER_LEVEL, 500, 100, 0) === 60, `得 ${groundBelow(NO_FLOATER_LEVEL, 500, 100, 0)}`);
check('无 floaters 字段时浮岛位置无地面：x=2540、y=150 → null', groundBelow(NO_FLOATER_LEVEL, 2540, 150, 0) === null, `得 ${groundBelow(NO_FLOATER_LEVEL, 2540, 150, 0)}`);

console.log('== groundBelow：移动浮岛瞬时位置 ==');
check('浮岛 B t=0：x=2840、y=250 → 220', groundBelow(TEST_LEVEL, 2840, 250, 0) === 220, `得 ${groundBelow(TEST_LEVEL, 2840, 250, 0)}`);
check('浮岛 B t=0.75：x=2920、y=250 → 220（浮岛移到 [2840,3000]）', groundBelow(TEST_LEVEL, 2920, 250, 0.75) === 220, `得 ${groundBelow(TEST_LEVEL, 2920, 250, 0.75)}`);
check('浮岛 B t=0.75：x=2760、y=250 → null（浮岛已移走，该处无地面）', groundBelow(TEST_LEVEL, 2760, 250, 0.75) === null, `得 ${groundBelow(TEST_LEVEL, 2760, 250, 0.75)}`);
check('浮岛 A（静止）：x=2540、y=150 → 120', groundBelow(TEST_LEVEL, 2540, 150, 0) === 120, `得 ${groundBelow(TEST_LEVEL, 2540, 150, 0)}`);
check('浮岛 A 顶 120 高于 y=100 时不算"下方"：x=2540、y=100 → null', groundBelow(TEST_LEVEL, 2540, 100, 0) === null, `得 ${groundBelow(TEST_LEVEL, 2540, 100, 0)}`);

// landingTop 简写：lt(prevX, prevY, prevTime, newX, newY, newTime)
function lt(px, py, pt, nx, ny, nt) {
    return landingTop(TEST_LEVEL, px, py, pt, nx, ny, nt);
}
function topOf(r) { return r === null ? null : r.top; }
function xOf(r) { return r === null ? null : r.x; }

console.log('== landingTop：垂直下落与无跨越 ==');
check('垂直落到基线地面：(500,100)→(500,50) 落顶 60、x=500', (() => {
    const r = lt(500, 100, 0, 500, 50, 1 / 60);
    return r !== null && r.top === 60 && close(r.x, 500, 1e-9);
})(), JSON.stringify(lt(500, 100, 0, 500, 50, 1 / 60)));
check('落到中岛：(1670,150)→(1670,80) 落顶 100（不穿到 60）', (() => {
    const r = lt(1670, 150, 0, 1670, 80, 1 / 60);
    return r !== null && r.top === 100 && close(r.x, 1670, 1e-9);
})(), JSON.stringify(lt(1670, 150, 0, 1670, 80, 1 / 60)));
check('快落穿过高台顶与地面：(1800,250)→(1800,50) 落最高顶 220，不穿透到 60', (() => {
    const r = lt(1800, 250, 0, 1800, 50, 1 / 60);
    return r !== null && r.top === 220 && close(r.x, 1800, 1e-9);
})(), JSON.stringify(lt(1800, 250, 0, 1800, 50, 1 / 60)));
check('掉进沟壑：(1990,100)→(1990,50) 无跨越 → null', lt(1990, 100, 0, 1990, 50, 1 / 60) === null, JSON.stringify(lt(1990, 100, 0, 1990, 50, 1 / 60)));
check('无竖直位移：(500,100)→(520,100) → null', lt(500, 100, 0, 520, 100, 1 / 60) === null, JSON.stringify(lt(500, 100, 0, 520, 100, 1 / 60)));
check('上升不落地：(500,50)→(500,100) → null', lt(500, 50, 0, 500, 100, 1 / 60) === null, JSON.stringify(lt(500, 50, 0, 500, 100, 1 / 60)));
check('恰好站在顶面上下一帧：(500,60)→(500,59) 落顶 60（prevY==T 也算跨越）', (() => {
    const r = lt(500, 60, 0, 500, 59, 1 / 60);
    return r !== null && r.top === 60 && close(r.x, 500, 1e-9);
})(), JSON.stringify(lt(500, 60, 0, 500, 59, 1 / 60)));

console.log('== landingTop：中岛左右边缘（水平跨越） ==');
check('中岛左缘 1600：(1590,110)→(1610,90) 交点 x=1600 落顶 100', (() => {
    const r = lt(1590, 110, 0, 1610, 90, 1 / 60);
    return r !== null && r.top === 100 && close(r.x, 1600, 1e-9);
})(), JSON.stringify(lt(1590, 110, 0, 1610, 90, 1 / 60)));
check('中岛左缘外侧：(1590,110)→(1605,90) 交点 x=1597.5 在岛外 → null（不误判落地）', lt(1590, 110, 0, 1605, 90, 1 / 60) === null, JSON.stringify(lt(1590, 110, 0, 1605, 90, 1 / 60)));
check('中岛右缘 1740：(1730,110)→(1750,90) 交点 x=1740 落顶 100', (() => {
    const r = lt(1730, 110, 0, 1750, 90, 1 / 60);
    return r !== null && r.top === 100 && close(r.x, 1740, 1e-9);
})(), JSON.stringify(lt(1730, 110, 0, 1750, 90, 1 / 60)));
check('中岛右缘外侧：(1730,110)→(1760,90) 交点 x=1745 在岛外 → null（不误判落地）', lt(1730, 110, 0, 1760, 90, 1 / 60) === null, JSON.stringify(lt(1730, 110, 0, 1760, 90, 1 / 60)));

console.log('== landingTop：高台左右边缘（水平跨越） ==');
check('高台左缘 1740：(1730,230)→(1750,210) 交点 x=1740 落顶 220', (() => {
    const r = lt(1730, 230, 0, 1750, 210, 1 / 60);
    return r !== null && r.top === 220 && close(r.x, 1740, 1e-9);
})(), JSON.stringify(lt(1730, 230, 0, 1750, 210, 1 / 60)));
check('高台左缘外侧：(1730,230)→(1745,210) 交点 x=1737.5 在台外 → null（不误判落地）', lt(1730, 230, 0, 1745, 210, 1 / 60) === null, JSON.stringify(lt(1730, 230, 0, 1745, 210, 1 / 60)));
check('高台右缘 1980：(1970,230)→(1990,210) 交点 x=1980 落顶 220', (() => {
    const r = lt(1970, 230, 0, 1990, 210, 1 / 60);
    return r !== null && r.top === 220 && close(r.x, 1980, 1e-9);
})(), JSON.stringify(lt(1970, 230, 0, 1990, 210, 1 / 60)));
check('高台右缘外侧：(1970,230)→(2000,210) 交点 x=1985 在台外 → null（不误判落地）', lt(1970, 230, 0, 2000, 210, 1 / 60) === null, JSON.stringify(lt(1970, 230, 0, 2000, 210, 1 / 60)));

console.log('== landingTop：静止浮岛 A 左右边缘 ==');
check('浮岛 A 左缘 2460：(2450,130)→(2470,110) 交点 x=2460 落顶 120', (() => {
    const r = lt(2450, 130, 0, 2470, 110, 1 / 60);
    return r !== null && r.top === 120 && close(r.x, 2460, 1e-9);
})(), JSON.stringify(lt(2450, 130, 0, 2470, 110, 1 / 60)));
check('浮岛 A 左缘外侧：(2450,130)→(2455,110) 交点 x=2452.5 在岛外 → null', lt(2450, 130, 0, 2455, 110, 1 / 60) === null, JSON.stringify(lt(2450, 130, 0, 2455, 110, 1 / 60)));
check('浮岛 A 右缘 2620：(2610,130)→(2630,110) 交点 x=2620 落顶 120', (() => {
    const r = lt(2610, 130, 0, 2630, 110, 1 / 60);
    return r !== null && r.top === 120 && close(r.x, 2620, 1e-9);
})(), JSON.stringify(lt(2610, 130, 0, 2630, 110, 1 / 60)));
check('浮岛 A 右缘外侧：(2610,130)→(2640,110) 交点 x=2625 在岛外 → null', lt(2610, 130, 0, 2640, 110, 1 / 60) === null, JSON.stringify(lt(2610, 130, 0, 2640, 110, 1 / 60)));

console.log('== landingTop：移动浮岛 B 交点时刻判定（tCross） ==');
check('浮岛 B 垂直落：(2900,230)→(2900,210) 落顶 220、x=2900', (() => {
    const r = lt(2900, 230, 0, 2900, 210, 1 / 60);
    return r !== null && r.top === 220 && close(r.x, 2900, 1e-9);
})(), JSON.stringify(lt(2900, 230, 0, 2900, 210, 1 / 60)));
check('浮岛 B 左缘：上一帧内在、交点时刻已移走 → null（x=2760.5，t=0 时在 [2760,2920] 内，tCross 时左缘已移到 2761.4）', lt(2760.5, 230, 0, 2760.5, 210, 1 / 60) === null, JSON.stringify(lt(2760.5, 230, 0, 2760.5, 210, 1 / 60)));
check('浮岛 B 右缘：上一帧外、交点时刻已移入 → 落顶 220（x=2920.5，t=0 时在 [2760,2920] 外，tCross 时右缘已移到 2921.4）', (() => {
    const r = lt(2920.5, 230, 0, 2920.5, 210, 1 / 60);
    return r !== null && r.top === 220 && close(r.x, 2920.5, 1e-9);
})(), JSON.stringify(lt(2920.5, 230, 0, 2920.5, 210, 1 / 60)));

console.log(`\n地面接口扫测：${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
