// GameBootstrap 启动接线 + GameFlow 重试的 Node 级测试（第一阶段新增，阶段 4 改）。
// 跑法：node tools/verify/bootstrap-check.mjs（脚本开头先 tsc 编译，读 tools/verify/dist）。
// 做法：用 cc-mock.cjs（带真实子节点树、addComponent 调 onLoad）把编译后的
// GameBootstrap 跑起来，断言：
//   1. 只挂 GameBootstrap 一个组件，就能把 5 个表现层组件挂齐、GameFlow 启动；
//   2. 第一关几何体按 FIRST_LEVEL_V2 建出来（浮岛/木箱/弹簧/旗子都在 LevelRoot 下）；
//   3. HUD 文案正确（关卡名、教学提示）；
//   4. 模拟一次拖动+松手冲刺，跑满 700 帧后点重试，关卡重建、羊回出生点、不崩。
// 测的是启动接线与流程逻辑，不是编辑器运行：编辑器里节点名字、相机角度、
// HUD 排版能不能对上，仍须编辑器实际验证（第二阶段）。
//
// 阶段 4 改动（v7 §4 阶段 4 第 3 条 + 3 处冲突修法，见阶段 4 实施报告）：
//   - 弹簧断言 2 → 6（V2 有 3 根弹簧，每根底座+弹簧圈两个节点，计划明文要求）；
//   - 总览断言改为两次运行、两个分支都断言：A 轮（overview=true）+ B 轮（overview=false，新增 4 项）；
//   - 冲突 A：CameraRig 代码默认值已改为 false（阶段 4 第 2 条），mock 没有场景文件可覆盖，
//     A 轮须在 onLoad 之后显式设 rig.overview = true 再 snap()（模拟场景文件里存的 true），
//     两条总览断言内容不动；B 轮同理显式设 false。断言总数 31 → 35。
//   - 冲突 B：V2 旗丘本身就是地形段 [3600,3960]@240，LevelView.build 的土坡特例须跳过，
//     故“小土坡建出来了”改为断言 V2 下无土坡（terrain-hill 不存在），与阶段 3 levelview
//     测试第 3 项“无多余土坡”同一规则；断言不删除，只改期望。
//   - 冲突 C：跟随相机下标准拖动只得约 0.55 蓄力、发射以 too-weak 停稳、结果文案被清空，
//     故 A 轮（总览相机）仍用原拖动（总览下蓄力 1.0，发射坠落重生后文案保留“冲啊！”）；
//     B 轮另用标准拖动只验相机跟随，不验结果文案。断言本身不动，只改测试输入所处的相机模式。
// mock 局限：mock 里不跑引擎的组件 update 循环，B 轮第 (3) 项须每帧手动调 rig.update(dt)
// 模拟引擎，否则相机 X 不会动；这是测试驱动方式，不是被测代码的问题。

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
const { LevelView } = require('./dist/scripts/components/LevelView.js');
const { HudView } = require('./dist/scripts/components/HudView.js');
const { CameraRig } = require('./dist/scripts/components/CameraRig.js');
const { EffectsView } = require('./dist/scripts/components/EffectsView.js');
const { FIRST_LEVEL } = require('./dist/scripts/core/first-level.js');
const { cameraBounds } = require('./dist/scripts/core/screen-mapping.js');

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
    if (cond) { pass++; console.log(`  PASS ${name}`); }
    else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}

function fireTouch(type, x, y) {
    const h = cc.input._handlers[type];
    if (!h) throw new Error(`没有 ${type} 的订阅`);
    h.cb.call(h.target, new cc.EventTouch({ x, y }));
}

// ---- 搭一个最小“编辑器场景”：节点名字按 EDITOR-SETUP.md ----
// 抽成函数供 A/B 两轮复用：每轮搭一套全新的节点与 GameBootstrap。
// 注意：不用 addComponent 建它——真实引擎里编辑器是先把 @property 从场景文件
// 反序列化好、再调 onLoad；桩的 addComponent 会同步调 onLoad，
// 那时 @property 还没填，会先报一次缺节点。直接 new + 填好属性 + 调 onLoad，
// 才是编辑器的真实顺序。
function buildScene() {
    const gameNode = new cc.Node('Game');
    const sheepNode = new cc.Node('Sheep');
    const levelRoot = new cc.Node('LevelRoot');
    const mainCamera = new cc.Node('MainCamera');
    // 真实场景里 MainCamera 节点上有 Camera 组件（CameraRig.onLoad 读它设背景色）；
    // 测试里也要挂上，否则 onLoad 的 clearColor 路径测不到。
    mainCamera.addComponent(cc.Camera);
    const canvas = new cc.Node('Canvas');
    const hudRoot = new cc.Node('HUD');
    hudRoot.parent = canvas;
    function labelNode(name) {
        const n = new cc.Node(name);
        n.addComponent(cc.Label);
        n.parent = hudRoot;
        return n;
    }
    function barNode(name) {
        const n = new cc.Node(name);
        n.addComponent(cc.ProgressBar);
        n.parent = hudRoot;
        return n;
    }
    function buttonNode(name) {
        const n = new cc.Node(name);
        n.addComponent(cc.Button);
        n.parent = hudRoot;
        return n;
    }
    const levelLabel = labelNode('LevelLabel');
    const teachingLabel = labelNode('TeachingLabel');
    const chargeBar = barNode('ChargeBar');
    const chargeLabel = labelNode('ChargeLabel');
    const woolLabel = labelNode('WoolLabel');
    const resultLabel = labelNode('ResultLabel');
    const retryBtn = buttonNode('RetryButton');
    const pauseBtn = buttonNode('PauseButton');

    // ---- 只挂 GameBootstrap 一个组件，启动 ----
    const bootstrap = new GameBootstrap();
    bootstrap.node = gameNode;
    bootstrap.sheepNode = sheepNode;
    bootstrap.levelRoot = levelRoot;
    bootstrap.mainCamera = mainCamera;
    bootstrap.hudRoot = hudRoot;
    bootstrap.onLoad();
    return { bootstrap, gameNode, sheepNode, levelRoot, mainCamera, hudRoot, levelLabel, teachingLabel, chargeBar, chargeLabel, woolLabel, resultLabel, retryBtn, pauseBtn };
}

// ================= A 轮：overview = true（总览模式，默认） =================
// 冲突 A 修法：CameraRig 代码默认值已改为 false，mock 没有场景文件可覆盖，
// 故 onLoad 之后显式设 rig.overview = true 再 snap()，模拟场景文件里存的 true。
// 两条总览断言内容不动。
const A = buildScene();
const rigA = A.mainCamera.getComponent(CameraRig);
rigA.overview = true;
rigA.snap();

console.log('== A 轮：启动接线（总览模式） ==');
check('SheepView 挂到 Sheep 上', A.sheepNode.getComponent(SheepView) !== null);
check('LevelView 挂到 LevelRoot 上', A.levelRoot.getComponent(LevelView) !== null);
check('HudView 挂到 HUD 上', A.hudRoot.getComponent(HudView) !== null);
check('EffectsView 挂到 Game 上', A.gameNode.getComponent(EffectsView) !== null);
check('CameraRig 挂到 MainCamera 上', A.mainCamera.getComponent(CameraRig) !== null);
check('CameraRig.target 是 Sheep', A.mainCamera.getComponent(CameraRig)?.target === A.sheepNode);
check('Sheep 有 3D 身体（Sheep3DBody）', A.sheepNode.getChildByName('Sheep3DBody') !== null);
// 全景总览（临时验收）：相机应固定在关卡中心、拉远框住整关，背景为浅天蓝。
check('总览模式默认开启', rigA?.overview === true);
check('总览相机在 (480,1390,1400)', A.mainCamera.position.x === 480 && A.mainCamera.position.y === 1390 && A.mainCamera.position.z === 1400,
    `pos=(${A.mainCamera.position.x},${A.mainCamera.position.y},${A.mainCamera.position.z})`);
const camA = A.mainCamera.getComponent(cc.Camera);
check('背景为浅天蓝', camA && camA.clearColor.r === 135 && camA.clearColor.g === 206 && camA.clearColor.b === 235,
    `clearColor=(${camA?.clearColor.r},${camA?.clearColor.g},${camA?.clearColor.b})`);

console.log('== A 轮：第一关几何体（FIRST_LEVEL_V2） ==');
const builtNames = A.levelRoot._children.map((c) => c.name);
check('浮岛建出来了', builtNames.some((n) => n.startsWith('terrain-grass')));
// 冲突 B 修法：V2 旗丘本身就是地形段 [3600,3960]@240，LevelView.build 第 63 行的
// 土坡特例（flag.y 与某段顶面相等时跳过）须跳过，故 V2 下无 terrain-hill；
// 与阶段 3 levelview 测试第 3 项“无多余土坡”同一规则。断言不删除，只改期望。
check('V2 下无多余土坡（旗丘即地形段）', !builtNames.includes('terrain-hill'), `built=[${builtNames.filter((n) => n.startsWith('terrain-')).join(',')}]`);
check('木箱建出来了', builtNames.some((n) => n === 'mechanism-crate'));
// 阶段 4 计划明文：弹簧断言 2 → 6。V2 有 3 根弹簧（S1 1480、S2 2370、S3 3480），
// LevelView.buildMechanism 的 spring 分支返回 [base, coil] 两个节点，3×2=6。
check('弹簧建出来了（3 根×底座+弹簧圈=6）', builtNames.filter((n) => n.startsWith('mechanism-spring')).length === 6,
    `count=${builtNames.filter((n) => n.startsWith('mechanism-spring')).length}`);
check('旗杆+旗面建出来了', builtNames.includes('flag-pole') && builtNames.includes('flag-cloth'));
check('羊在出生点 (120,60)', A.sheepNode.position.x === 120 && A.sheepNode.position.y === 60);

console.log('== A 轮：HUD 文案 ==');
check('关卡名显示', A.levelLabel.getComponent(cc.Label).string.includes('第一次犟起来'));
check('教学提示显示', A.teachingLabel.getComponent(cc.Label).string.includes('按住蓬松羊'));
check('开局羊毛状态已同步', A.woolLabel.getComponent(cc.Label).string === '羊毛：蓬松', `wool=${A.woolLabel.getComponent(cc.Label).string}`);
check('蓄力条初始为 0', A.chargeBar.getComponent(cc.ProgressBar).progress === 0);

// ---- A 轮：模拟一次拖动 + 松手冲刺（总览相机下，标准拖动蓄力 1.0） ----
// 冲突 C：跟随相机下标准拖动只得约 0.55 蓄力、发射以 too-weak 停稳、结果文案被清空；
// A 轮是总览相机，标准拖动仍得蓄力 1.0，发射坠落重生后文案保留“冲啊！”，断言本身不动。
fireTouch('touch-start', 360, 640);
fireTouch('touch-move', 100, 640);
const powerAfterDrag = A.chargeBar.getComponent(cc.ProgressBar).progress;
check('拖动后蓄力条 > 0', powerAfterDrag > 0, `power=${powerAfterDrag}`);
fireTouch('touch-end', 100, 640);
// 松手后文字不重叠：冲刺开始时旧的蓄力档位文字应已清掉，只剩结果文字“冲啊！”
check('松手后蓄力文字已清掉', A.chargeLabel.getComponent(cc.Label).string === '', `charge=${A.chargeLabel.getComponent(cc.Label).string}`);
check('松手后结果显示“冲啊！”', A.resultLabel.getComponent(cc.Label).string === '冲啊！', `result=${A.resultLabel.getComponent(cc.Label).string}`);
// 跑满 700 帧（> 6 秒最大冲刺时长），冲刺一定分出胜负
for (let i = 0; i < 700; i++) A.bootstrap.update(1 / 60);
const resultAfterSprint = A.resultLabel.getComponent(cc.Label).string;
check('冲刺结束后有结果文案', resultAfterSprint !== '', `result=${resultAfterSprint}`);

// ---- A 轮：点重试：关卡重建、羊回出生点 ----
const oldTerrain = A.levelRoot._children.find((c) => c.name.startsWith('terrain-grass'));
const retryHandler = A.retryBtn._handlers['click'];
check('重试按钮已接回调', typeof retryHandler === 'function');
retryHandler();
const rebuiltNames = A.levelRoot._children.map((c) => c.name);
check('重试后旧浮岛被清掉', oldTerrain !== undefined && !A.levelRoot._children.includes(oldTerrain));
check('重试后浮岛重建', rebuiltNames.some((n) => n.startsWith('terrain-grass')));
check('重试后木箱重建', rebuiltNames.some((n) => n === 'mechanism-crate'));
check('重试后羊回出生点 (120,60)', A.sheepNode.position.x === 120 && A.sheepNode.position.y === 60);
check('重试后蓄力条清零', A.chargeBar.getComponent(cc.ProgressBar).progress === 0);
check('重试后结果文案清掉', A.resultLabel.getComponent(cc.Label).string === '');

// ================= B 轮：overview = false（跟随模式，新增 4 项） =================
// onLoad 后显式设 rig.overview = false 再 snap()，与 A 轮显式设 true 对称。
// 注意：搭 B 轮场景会重注册全局 input 触摸回调（mock 的 input._handlers 是单例），
// 此后 fireTouch 走 B 轮的 GameFlow；A 轮已跑完，不受影响。
const B = buildScene();
const rigB = B.mainCamera.getComponent(CameraRig);
rigB.overview = false;
rigB.snap();

console.log('== B 轮：跟随模式相机 ==');
// (1) 相机 Y=560 且 Z=560（跟随镜头固定值）
check('B 轮：跟随相机 Y=560 且 Z=560', B.mainCamera.position.y === 560 && B.mainCamera.position.z === 560,
    `pos=(${B.mainCamera.position.x},${B.mainCamera.position.y},${B.mainCamera.position.z})`);
// (2) 相机 X 在 [rig.minX, rig.maxX] 内（开局羊在出生点，相机 X 应被夹到 minX）
check('B 轮：跟随相机 X 在边界内', B.mainCamera.position.x >= rigB.minX && B.mainCamera.position.x <= rigB.maxX,
    `x=${B.mainCamera.position.x} minX=${rigB.minX} maxX=${rigB.maxX}`);
// (4) rig.minX/maxX 等于 cameraBounds(3960, mockScreen) 的现算返回值
// （用纯函数现算，不硬编码；mock 屏幕是 720×1280，期望按 mock 屏幕尺寸算）。
const mockScreen = cc.view.getVisibleSize();
const expectedBounds = cameraBounds(3960, mockScreen);
check('B 轮：相机边界等于 cameraBounds 现算值', Math.abs(rigB.minX - expectedBounds.minX) < 1e-6 && Math.abs(rigB.maxX - expectedBounds.maxX) < 1e-6,
    `minX=${rigB.minX} maxX=${rigB.maxX} expected=(${expectedBounds.minX},${expectedBounds.maxX}) screen=${mockScreen.width}x${mockScreen.height}`);
// (3) 发一次发射并跑若干帧后，相机 X 随羊位置移动。
// mock 里不跑引擎的组件 update 循环，须每帧手动调 rig.update(dt) 模拟引擎，
// 否则相机 X 不会动（测试驱动方式，不是被测代码的问题）。
const camXBefore = B.mainCamera.position.x;
fireTouch('touch-start', 360, 640);
fireTouch('touch-move', 100, 640);
fireTouch('touch-end', 100, 640);
for (let i = 0; i < 120; i++) { B.bootstrap.update(1 / 60); rigB.update(1 / 60); }
const camXAfter = B.mainCamera.position.x;
const sheepXAfter = B.sheepNode.position.x;
check('B 轮：发射后相机 X 随羊移动', camXAfter > camXBefore + 50 && Math.abs(camXAfter - Math.max(rigB.minX, Math.min(rigB.maxX, sheepXAfter))) < 50,
    `camX ${camXBefore} → ${camXAfter}，羊 x=${sheepXAfter}`);

console.log(`\nbootstrap-check: ${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
