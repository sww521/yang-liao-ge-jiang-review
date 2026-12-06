// P1 步骤 4 阶段 5 修复扫测：RetryButton 显隐生命周期（HudView.setRetryVisible）。
// 跑法：node tools/verify/sweep-v2-hud.mjs（脚本开头先 tsc 编译，读 tools/verify/dist）。
// 背景（阶段 5 预览问题排查，第十七提交 3733e1b8）：RetryButton 节点在场景里默认激活，
// 而全工程没有任何代码控制过它的显隐，导致预览一打开中央就显示「再试」按钮。
// ChatGPT 批准的最小修复（只改 HudView.ts）：新增 setRetryVisible(v)，showLevel 调
// false（开局与每次重试重载关卡时都隐藏——不要只放 onLoad，onLoad 不在重试时重跑），
// showWin / showLose 调 true（结算后显示）。
// 做法：复用 bootstrap-check.mjs 的 mock 搭法（先 tsc 编译、把 'cc' 劫持到 cc-mock.cjs），
// 用真实 GameBootstrap 搭出最小场景驱动真实 GameFlow/HudView。
// mock 能力说明：cc-mock.cjs 的 Node 构造时即有 this.active = true（可读写，与真实引擎
// 新建节点默认激活一致），无需补 mock——本测试直接用它模拟“场景默认激活”的初始状态。
// 不测编辑器运行：真实场景里按钮是否默认激活、Inspector 里是否可见，仍须 Creator 目视核对。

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
const { HudView } = require('./dist/scripts/components/HudView.js');
const { CameraRig } = require('./dist/scripts/components/CameraRig.js');

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
    if (cond) { pass++; console.log(`  PASS ${name}`); }
    else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}

// ---- 搭一个最小“编辑器场景”：节点名字按 EDITOR-SETUP.md ----
// 与 bootstrap-check.mjs 的 buildScene 同款搭法：直接 new + 填好 @property + 调 onLoad，
// 才是编辑器的真实顺序（不用 addComponent 建 GameBootstrap，否则 onLoad 时属性还没填）。
function buildScene() {
    const gameNode = new cc.Node('Game');
    const sheepNode = new cc.Node('Sheep');
    const levelRoot = new cc.Node('LevelRoot');
    const mainCamera = new cc.Node('MainCamera');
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
    labelNode('LevelLabel');
    labelNode('TeachingLabel');
    barNode('ChargeBar');
    labelNode('ChargeLabel');
    labelNode('WoolLabel');
    const resultLabel = labelNode('ResultLabel');
    const retryBtn = buttonNode('RetryButton');
    buttonNode('PauseButton');

    const bootstrap = new GameBootstrap();
    bootstrap.node = gameNode;
    bootstrap.sheepNode = sheepNode;
    bootstrap.levelRoot = levelRoot;
    bootstrap.mainCamera = mainCamera;
    bootstrap.hudRoot = hudRoot;
    bootstrap.onLoad();
    return { bootstrap, hudRoot, retryBtn, resultLabel };
}

const S = buildScene();
const hud = S.hudRoot.getComponent(HudView);
const retryBtn = S.retryBtn;

// ---- ① 启动完成（loadLevel 调过 showLevel）后 RetryButton 为隐藏 ----
// mock 节点构造时 active 恒为 true（模拟场景默认激活），若 showLevel 没调
// setRetryVisible(false)，这里仍是 true，断言即失败——这正是原 bug 的复现。
check('① 开局 RetryButton 隐藏', retryBtn.active === false, `active=${retryBtn.active}`);

// ---- ② 调 showLose 后 RetryButton 显示 ----
hud.showLose('掉沟里了');
check('② showLose 后 RetryButton 显示', retryBtn.active === true, `active=${retryBtn.active}`);

// ---- ③ 调 showWin 后 RetryButton 显示（先回开局状态再验，避免只测了 ② 的残留） ----
hud.showLevel({ name: 'x', world: 'y', teaching: 't' });
check('③-a showLevel 后 RetryButton 再次隐藏', retryBtn.active === false, `active=${retryBtn.active}`);
hud.showWin(3);
check('③-b showWin 后 RetryButton 显示', retryBtn.active === true, `active=${retryBtn.active}`);

// ---- ④ retry()（点重试按钮回调）后 RetryButton 回到隐藏 ----
// 重试回调是 HudView.onLoad 里绑在 RetryButton 上的 click 处理（调 GameFlow.retry → loadLevel → showLevel）。
// mock 里不跑真实点击，直接调存下的 click 回调，与 bootstrap-check 的点重试断言同款做法。
const retryHandler = retryBtn._handlers['click'];
check('④-a 重试按钮已接回调', typeof retryHandler === 'function');
retryHandler();
check('④-b retry() 后 RetryButton 隐藏', retryBtn.active === false, `active=${retryBtn.active}`);
check('④-c retry() 后结果文案已清掉', S.resultLabel.getComponent(cc.Label).string === '',
    `result=${S.resultLabel.getComponent(cc.Label).string}`);

// ---- ⑤ showSprint / clearResult 不改变按钮显隐 ----
// showSprint 与 clearResult 均未调 setRetryVisible：开局隐藏时调 showSprint 仍隐藏，
// 结算显示时调 clearResult 仍显示，结算显示时调 showSprint 仍显示。
hud.showSprint();
check('⑤-a 开局隐藏时 showSprint 不显示按钮', retryBtn.active === false, `active=${retryBtn.active}`);
hud.showLose('掉沟里了');
hud.clearResult();
check('⑤-b 结算显示时 clearResult 不隐藏按钮', retryBtn.active === true, `active=${retryBtn.active}`);
hud.showSprint();
check('⑤-c 结算显示时 showSprint 不隐藏按钮', retryBtn.active === true, `active=${retryBtn.active}`);

// ---- ⑥ 容错：HUD 下缺 RetryButton 节点时 setRetryVisible 不抛错 ----
// HudView 的 retryButton 字段为 null 时方法内有 guard；直接驱动一个没有 RetryButton
// 子节点的 HudView 实例验证这一点（真实场景里节点齐全时走不到这条分支）。
const bareHudRoot = new cc.Node('HUD');
const bareHud = new HudView();
bareHud.node = bareHudRoot;
bareHud.onLoad();
let noThrow = true;
try {
    bareHud.setRetryVisible(true);
    bareHud.setRetryVisible(false);
} catch (e) {
    noThrow = false;
}
check('⑥ 缺 RetryButton 节点时 setRetryVisible 不抛错', noThrow);

console.log(`\nsweep-v2-hud: ${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
