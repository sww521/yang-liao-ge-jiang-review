// P1 步骤 4 阶段 3 表现层扫测：V2 数据在 LevelView.build 里的节点正确性。
// 跑法：node tools/verify/sweep-v2-levelview.mjs（脚本开头先 tsc 编译，读 tools/verify/dist）。
// 做法：复用 bootstrap-check.mjs 的 mock 搭法（先 tsc 编译、把 'cc' 劫持到 cc-mock.cjs）；
// 直接实例化真实 LevelView（new LevelView() + 填 node，不走 GameBootstrap——build 是独立方法），
// 调 build(FIRST_LEVEL_V2)，读 LevelRoot 的子节点树断言。
//
// mock 局限（已核对，写死在这里）：mock 的 primitives.box 返回 {}（丢弃几何参数），
// Mesh 不保留几何体，因此盒子宽/高/深在 mock 里不可读；本测试用中心位置作可观测代理——
// 中心 = 顶面 − 高/2，高度错了中心就错（高台薄板第 ② 项就是这么验的）；
// 宽度由中心 x = (x0+x1)/2 间接覆盖。字面尺寸（boxNode 调用的 width/height/length 参数）
// 以代码检查为准，真实尺寸以 Creator 目视核对为准（见计划 §10 第 3 项）。
// 不得把本测试说成"已验证盒子尺寸"。
//
// 本文件断言的 ①–⑦ 组按计划 §4 阶段 3；第 ⑧ 组 syncFloaters 是本文件额外加的
// （syncFloaters 是阶段 3 新增的公开方法，计划的 7 组未覆盖它；阶段 4 的流程测试
// 另有"每帧浮岛显示位置测试"，两者互补，不重复）。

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
const { LevelView } = require('./dist/scripts/components/LevelView.js');
const { FIRST_LEVEL_V2 } = require('./dist/scripts/core/first-level.js');

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
    if (cond) { pass++; console.log(`  PASS ${name}`); }
    else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}

// ---- 直接驱动真实 LevelView，不走 GameBootstrap ----
const levelRoot = new cc.Node('LevelRoot');
const lv = new LevelView();
lv.node = levelRoot;
lv.build(FIRST_LEVEL_V2);

const kids = () => levelRoot.children;
const byName = (prefix) => kids().filter((k) => k.name.startsWith(prefix));
const at = (x, y) => kids().find((k) => k.position.x === x && k.position.y === y) || null;

// ---- ① 7 段地形节点：数量与中心位置集合 ----
check('① 地形节点恰好 7 个', byName('terrain-').length === 7, `实际 ${byName('terrain-').length}`);
const expectedCenters = [
    [800, 0], [1670, 40], [1860, 200], [1860, 0], [2200, 0], [3320, 0], [3780, 180],
];
for (const [x, y] of expectedCenters) {
    check(`① 地形中心 (${x},${y}) 存在`, at(x, y) !== null);
}

// ---- ② 高台薄板：中心 (1860,200)；错建成普通盒子时中心会是 (1860,160) ----
check('② 高台薄板中心 (1860,200) 存在', at(1860, 200) !== null);
check('② 无错建的普通盒子中心 (1860,160)', at(1860, 160) === null);

// ---- ③ 无多余土坡 ----
check('③ 无 terrain-hill 节点', byName('terrain-hill').length === 0);

// ---- ④ 4 座浮岛节点：数量与 t=0 位置 ----
check('④ 浮岛节点恰好 4 个', byName('floater-').length === 4, `实际 ${byName('floater-').length}`);
const expectedFloaters = [
    ['floater-0', 2540, 60], ['floater-1', 2840, 160], ['floater-2', 2840, 60], ['floater-3', 3050, 100],
];
for (const [name, x, y] of expectedFloaters) {
    const n = levelRoot.getChildByName(name);
    check(`④ ${name} 在 (${x},${y})`, n !== null && n.position.x === x && n.position.y === y,
        n ? `实际 (${n.position.x},${n.position.y})` : '节点缺失');
}

// ---- ⑤ 星星节点：存在、位置、初始可见 ----
const star = levelRoot.getChildByName('star-gold');
check('⑤ 星星节点 star-gold 存在', star !== null);
check('⑤ 星星位置 (1670,180)', star !== null && star.position.x === 1670 && star.position.y === 180,
    star ? `实际 (${star.position.x},${star.position.y})` : '');
check('⑤ 星星初始 active === true', star !== null && star.active === true);

// ---- ⑥ hideStar()：隐藏星星，其余节点不受影响 ----
lv.hideStar();
check('⑥ hideStar 后星星 active === false', star !== null && star.active === false);
check('⑥ hideStar 后地形仍 7 个', byName('terrain-').length === 7);
check('⑥ hideStar 后浮岛仍 4 个', byName('floater-').length === 4);

// ---- ⑦ build() 重建后恢复：星星重现、地形 7、浮岛 4、旧节点已摘除 ----
// build 前先记下旧星星节点对象与子节点总数（7 地形 + 11 机关 + 2 旗 + 4 浮岛 + 1 星星 = 25）
const oldStar = star;
const totalBefore = kids().length;
check('⑦ 重建前子节点总数 25', totalBefore === 25, `实际 ${totalBefore}`);
lv.build(FIRST_LEVEL_V2);
const newStar = levelRoot.getChildByName('star-gold');
check('⑦ 重建后星星重新出现且 active === true', newStar !== null && newStar.active === true);
check('⑦ 重建后星星是新节点（旧节点已摘除）', newStar !== null && newStar !== oldStar);
check('⑦ 重建后地形回 7 个', byName('terrain-').length === 7);
check('⑦ 重建后浮岛回 4 个', byName('floater-').length === 4);
check('⑦ 重建后子节点总数仍 25', kids().length === 25, `实际 ${kids().length}`);

// ---- ⑧ syncFloaters(time)：移动浮岛 B 跟时间走，静止浮岛不动，y 不动 ----
lv.syncFloaters(0.75);
const floaterB = levelRoot.getChildByName('floater-1');
check('⑧ t=0.75 时浮岛 B 移到 x=2920', floaterB !== null && floaterB.position.x === 2920,
    floaterB ? `实际 x=${floaterB.position.x}` : '节点缺失');
check('⑧ t=0.75 时浮岛 B 的 y 仍 160', floaterB !== null && floaterB.position.y === 160);
const floaterA = levelRoot.getChildByName('floater-0');
check('⑧ t=0.75 时静止浮岛 A 仍在 x=2540', floaterA !== null && floaterA.position.x === 2540);

console.log(`\nV2 表现层扫测：${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
