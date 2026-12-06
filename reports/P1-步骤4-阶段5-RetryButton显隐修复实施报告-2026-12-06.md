# P1 步骤 4 阶段 5：RetryButton 显隐修复实施报告（2026-12-06）

- 背景：第十七提交 3733e1b8 的预览问题排查结论（RetryButton 缺少显隐控制，场景默认激活导致开局显示）与最小修复方案，已获 ChatGPT 正式批准实施，批准时调整了隐藏位置：**隐藏放在 `showLevel()`，不只放 `onLoad()`**（onLoad 不在每次重试时重跑）。
- 实施范围：**仅修改 `HudView.ts` 一个源码文件**，并新增一个测试文件 `tools/verify/sweep-v2-hud.mjs`。未修改 GameFlow、GameBootstrap、场景、资源、物理参数和其他玩法逻辑；未进入下一阶段。
- 本报告由实施方交付、阿九独立复跑全部测试并逐行核对 Diff 后写成。

## 1. 实际修改文件数量：2 个

| 文件 | 动作 | 说明 |
|---|---|---|
| `assets/scripts/components/HudView.ts` | 修改 | 唯一改动的源码文件；**+9 行、−0 行**（纯新增，阿九用改前快照 `/tmp/HudView-before.ts` 逐行 diff 核实） |
| `tools/verify/sweep-v2-hud.mjs` | 新建（147 行） | 新增测试文件 |

- `tools/verify/cc-mock.cjs` 未动：mock 的 Node 构造时即有 `this.active = true`（可读写，与真实引擎新建节点默认激活一致），无需补支持。
- `tools/verify/dist/` 是 `tsc` 每次运行再生的编译产物，非源码改动。
- 代码里未留调试日志（`grep console.log HudView.ts` 为空）；未提交 Git，未推 GitHub。

## 2. HudView.ts 完整 Diff（阿九用改前快照逐行核实）

```diff
--- a/assets/scripts/components/HudView.ts（修改前，134 行）
+++ b/assets/scripts/components/HudView.ts（修改后，143 行）
@@ -78,10 +78,17 @@
         this.onRetry = cb;
     }
 
+    /** 重试按钮显隐：开局与每次重载关卡时隐藏（showLevel），结算后显示（showWin/showLose）。
+     * 场景里 RetryButton 节点默认激活，不在这里管显隐，预览一打开中央就挂着“重试”按钮。 */
+    public setRetryVisible(v: boolean): void {
+        if (this.retryButton) this.retryButton.active = v;
+    }
+
     public showLevel(level: LevelDef): void {
         if (this.levelLabel) this.levelLabel.string = `${level.name} · ${level.world}`;
         if (this.teachingLabel) this.teachingLabel.string = level.teaching;
         if (this.resultLabel) this.resultLabel.string = '';
+        this.setRetryVisible(false);
         this.showCharge({ power: 0, stage: 'light', risk: false, leanBackDeg: 0, ropeTension: 0, woolShake: 0 });
     }
 
@@ -119,11 +126,13 @@
     public showWin(stars: number): void {
         this.clearChargeDisplay();
         if (this.resultLabel) this.resultLabel.string = `过关啦！${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`;
+        this.setRetryVisible(true);
     }
 
     public showLose(reason: string): void {
         this.clearChargeDisplay();
         if (this.resultLabel) this.resultLabel.string = `翻车啦！${reason}`;
+        this.setRetryVisible(true);
     }
```

与批准方案逐项对照：新增 `setRetryVisible(v)`；`showLevel` 调 `false`（开局与每次重试重载关卡时都隐藏）；`showWin` / `showLose` 调 `true`；未在 `onLoad` 里隐藏；`retry()` 本身行为不变；未改 GameFlow、GameBootstrap、场景、资源、物理参数。

## 3. HudView.ts 修改后完整源码（143 行）

```ts
// HUD 表现组件（由 GameBootstrap 挂到 HUD 根节点上）
// 策划书 §8 UI：左上关卡与暂停；顶部目标；底部蓄力反馈、羊毛状态与执行按钮。
// 子节点按名字找，不用 @property 一个个拖：HUD 根节点下须有
// LevelLabel / TeachingLabel / ChargeBar / ChargeLabel / WoolLabel /
// ResultLabel / RetryButton / PauseButton（名字见 EDITOR-SETUP.md）。
// 缺哪个就在控制台报出来，不静默少一块 HUD。

import { _decorator, Component, Label, Node, ProgressBar, Button, resources, SpriteFrame } from 'cc';
import { ChargeFeedback } from '../core/game-state';
import { LevelDef, SheepType, WoolForm } from '../core/types';
import { SHEEP_DEFS } from '../core/sheep-data';

const { ccclass } = _decorator;

@ccclass('HudView')
export class HudView extends Component {
    private levelLabel: Label | null = null;
    private teachingLabel: Label | null = null;
    private chargeBar: ProgressBar | null = null;
    private chargeLabel: Label | null = null;
    private woolLabel: Label | null = null;
    private resultLabel: Label | null = null;
    private retryButton: Node | null = null;
    private pauseButton: Node | null = null;

    private onRetry: (() => void) | null = null;

    onLoad(): void {
        this.levelLabel = this.findLabel('LevelLabel');
        this.teachingLabel = this.findLabel('TeachingLabel');
        this.chargeBar = this.findProgressBar('ChargeBar');
        this.chargeLabel = this.findLabel('ChargeLabel');
        this.woolLabel = this.findLabel('WoolLabel');
        this.resultLabel = this.findLabel('ResultLabel');
        this.retryButton = this.findNode('RetryButton');
        this.pauseButton = this.findNode('PauseButton');

        this.retryButton?.getComponent(Button)?.node.on(Button.EventType.CLICK, () => {
            this.onRetry?.();
        });
        // 蓄力条填充图：场景里 barSprite 是空的，进度值能跑但填充看不见。
        // 运行时动态加载 assets/resources/white.png（64×64 纯白图，编辑器导入时
        // 自动生成 SpriteFrame）。只在没图时补，编辑器里以后指了别的图就不再覆盖。
        // 加载失败也不报错阻断：最坏情况回到原来“进度跑、填充看不见”的状态。
        if (this.chargeBar && !this.chargeBar.barSprite) {
            resources.load('white', SpriteFrame, (err, frame) => {
                if (!err && frame && this.chargeBar) {
                    this.chargeBar.barSprite = frame as SpriteFrame;
                }
            });
        }
    }

    private findNode(name: string): Node | null {
        const n = this.node.getChildByName(name);
        if (!n) console.warn(`[HudView] HUD 下缺子节点 ${name}：请在编辑器里按 EDITOR-SETUP.md 补上`);
        return n;
    }

    private findLabel(name: string): Label | null {
        const n = this.findNode(name);
        const c = n?.getComponent(Label) ?? null;
        if (n && !c) console.warn(`[HudView] ${name} 上缺 Label 组件`);
        return c;
    }

    private findProgressBar(name: string): ProgressBar | null {
        const n = this.findNode(name);
        const c = n?.getComponent(ProgressBar) ?? null;
        if (n && !c) console.warn(`[HudView] ${name} 上缺 ProgressBar 组件`);
        return c;
    }

    /** GameFlow 注入重试回调 */
    public bindRetry(cb: () => void): void {
        this.onRetry = cb;
    }

    /** 重试按钮显隐：开局与每次重载关卡时隐藏（showLevel），结算后显示（showWin/showLose）。
     * 场景里 RetryButton 节点默认激活，不在这里管显隐，预览一打开中央就挂着“重试”按钮。 */
    public setRetryVisible(v: boolean): void {
        if (this.retryButton) this.retryButton.active = v;
    }

    public showLevel(level: LevelDef): void {
        if (this.levelLabel) this.levelLabel.string = `${level.name} · ${level.world}`;
        if (this.teachingLabel) this.teachingLabel.string = level.teaching;
        if (this.resultLabel) this.resultLabel.string = '';
        this.setRetryVisible(false);
        this.showCharge({ power: 0, stage: 'light', risk: false, leanBackDeg: 0, ropeTension: 0, woolShake: 0 });
    }

    public showSheep(type: SheepType): void {
        if (this.teachingLabel) {
            const def = SHEEP_DEFS[type];
            this.teachingLabel.string = `${def.displayName}：${def.traits.join(' / ')}，适合${def.bestFor}`;
        }
    }

    public showWool(wool: WoolForm): void {
        if (this.woolLabel) this.woolLabel.string = wool === 'fluffy' ? '羊毛：蓬松' : '羊毛：瘦毛';
    }

    /** 蓄力条 + 档位文字；高风险区变红（策划书 §2.3） */
    public showCharge(fb: ChargeFeedback): void {
        if (this.chargeBar) this.chargeBar.progress = fb.power;
        if (this.chargeLabel) {
            const stageText = fb.stage === 'light' ? '轻拉' : fb.stage === 'medium' ? '中拉' : '重拉';
            this.chargeLabel.string = fb.risk ? `${stageText}！高风险区` : stageText;
        }
    }

    /** 清空蓄力显示（冲刺/胜负时调）：蓄力阶段已结束，旧的档位文字（“中拉”“重拉”）
     * 不能留在屏幕上和结果文字（“冲啊！”“过关啦！”）同时出现——松手后文字重叠
     * 的根因之一就是这里没清。蓄力条一并归零。 */
    private clearChargeDisplay(): void {
        if (this.chargeBar) this.chargeBar.progress = 0;
        if (this.chargeLabel) this.chargeLabel.string = '';
    }

    public showSprint(): void {
        this.clearChargeDisplay();
        if (this.resultLabel) this.resultLabel.string = '冲啊！';
    }

    public showWin(stars: number): void {
        this.clearChargeDisplay();
        if (this.resultLabel) this.resultLabel.string = `过关啦！${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`;
        this.setRetryVisible(true);
    }

    public showLose(reason: string): void {
        this.clearChargeDisplay();
        if (this.resultLabel) this.resultLabel.string = `翻车啦！${reason}`;
        this.setRetryVisible(true);
    }

    /** 清结果文字（停稳续拉时调：旧的胜负文字不能留在屏幕上） */
    public clearResult(): void {
        if (this.resultLabel) this.resultLabel.string = '';
    }

}
```

## 4. HudView.ts 修改前完整源码（134 行，改前快照）

除 §2 Diff 的 9 行新增外，其余逐行与修改后相同：

```ts
// HUD 表现组件（由 GameBootstrap 挂到 HUD 根节点上）
// 策划书 §8 UI：左上关卡与暂停；顶部目标；底部蓄力反馈、羊毛状态与执行按钮。
// 子节点按名字找，不用 @property 一个个拖：HUD 根节点下须有
// LevelLabel / TeachingLabel / ChargeBar / ChargeLabel / WoolLabel /
// ResultLabel / RetryButton / PauseButton（名字见 EDITOR-SETUP.md）。
// 缺哪个就在控制台报出来，不静默少一块 HUD。

import { _decorator, Component, Label, Node, ProgressBar, Button, resources, SpriteFrame } from 'cc';
import { ChargeFeedback } from '../core/game-state';
import { LevelDef, SheepType, WoolForm } from '../core/types';
import { SHEEP_DEFS } from '../core/sheep-data';

const { ccclass } = _decorator;

@ccclass('HudView')
export class HudView extends Component {
    private levelLabel: Label | null = null;
    private teachingLabel: Label | null = null;
    private chargeBar: ProgressBar | null = null;
    private chargeLabel: Label | null = null;
    private woolLabel: Label | null = null;
    private resultLabel: Label | null = null;
    private retryButton: Node | null = null;
    private pauseButton: Node | null = null;

    private onRetry: (() => void) | null = null;

    onLoad(): void {
        this.levelLabel = this.findLabel('LevelLabel');
        this.teachingLabel = this.findLabel('TeachingLabel');
        this.chargeBar = this.findProgressBar('ChargeBar');
        this.chargeLabel = this.findLabel('ChargeLabel');
        this.woolLabel = this.findLabel('WoolLabel');
        this.resultLabel = this.findLabel('ResultLabel');
        this.retryButton = this.findNode('RetryButton');
        this.pauseButton = this.findNode('PauseButton');

        this.retryButton?.getComponent(Button)?.node.on(Button.EventType.CLICK, () => {
            this.onRetry?.();
        });
        // 蓄力条填充图：场景里 barSprite 是空的，进度值能跑但填充看不见。
        // 运行时动态加载 assets/resources/white.png（64×64 纯白图，编辑器导入时
        // 自动生成 SpriteFrame）。只在没图时补，编辑器里以后指了别的图就不再覆盖。
        // 加载失败也不报错阻断：最坏情况回到原来“进度跑、填充看不见”的状态。
        if (this.chargeBar && !this.chargeBar.barSprite) {
            resources.load('white', SpriteFrame, (err, frame) => {
                if (!err && frame && this.chargeBar) {
                    this.chargeBar.barSprite = frame as SpriteFrame;
                }
            });
        }
    }

    private findNode(name: string): Node | null {
        const n = this.node.getChildByName(name);
        if (!n) console.warn(`[HudView] HUD 下缺子节点 ${name}：请在编辑器里按 EDITOR-SETUP.md 补上`);
        return n;
    }

    private findLabel(name: string): Label | null {
        const n = this.findNode(name);
        const c = n?.getComponent(Label) ?? null;
        if (n && !c) console.warn(`[HudView] ${name} 上缺 Label 组件`);
        return c;
    }

    private findProgressBar(name: string): ProgressBar | null {
        const n = this.findNode(name);
        const c = n?.getComponent(ProgressBar) ?? null;
        if (n && !c) console.warn(`[HudView] ${name} 上缺 ProgressBar 组件`);
        return c;
    }

    /** GameFlow 注入重试回调 */
    public bindRetry(cb: () => void): void {
        this.onRetry = cb;
    }

    public showLevel(level: LevelDef): void {
        if (this.levelLabel) this.levelLabel.string = `${level.name} · ${level.world}`;
        if (this.teachingLabel) this.teachingLabel.string = level.teaching;
        if (this.resultLabel) this.resultLabel.string = '';
        this.showCharge({ power: 0, stage: 'light', risk: false, leanBackDeg: 0, ropeTension: 0, woolShake: 0 });
    }

    public showSheep(type: SheepType): void {
        if (this.teachingLabel) {
            const def = SHEEP_DEFS[type];
            this.teachingLabel.string = `${def.displayName}：${def.traits.join(' / ')}，适合${def.bestFor}`;
        }
    }

    public showWool(wool: WoolForm): void {
        if (this.woolLabel) this.woolLabel.string = wool === 'fluffy' ? '羊毛：蓬松' : '羊毛：瘦毛';
    }

    /** 蓄力条 + 档位文字；高风险区变红（策划书 §2.3） */
    public showCharge(fb: ChargeFeedback): void {
        if (this.chargeBar) this.chargeBar.progress = fb.power;
        if (this.chargeLabel) {
            const stageText = fb.stage === 'light' ? '轻拉' : fb.stage === 'medium' ? '中拉' : '重拉';
            this.chargeLabel.string = fb.risk ? `${stageText}！高风险区` : stageText;
        }
    }

    /** 清空蓄力显示（冲刺/胜负时调）：蓄力阶段已结束，旧的档位文字（“中拉”“重拉”）
     * 不能留在屏幕上和结果文字（“冲啊！”“过关啦！”）同时出现——松手后文字重叠
     * 的根因之一就是这里没清。蓄力条一并归零。 */
    private clearChargeDisplay(): void {
        if (this.chargeBar) this.chargeBar.progress = 0;
        if (this.chargeLabel) this.chargeLabel.string = '';
    }

    public showSprint(): void {
        this.clearChargeDisplay();
        if (this.resultLabel) this.resultLabel.string = '冲啊！';
    }

    public showWin(stars: number): void {
        this.clearChargeDisplay();
        if (this.resultLabel) this.resultLabel.string = `过关啦！${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`;
    }

    public showLose(reason: string): void {
        this.clearChargeDisplay();
        if (this.resultLabel) this.resultLabel.string = `翻车啦！${reason}`;
    }

    /** 清结果文字（停稳续拉时调：旧的胜负文字不能留在屏幕上） */
    public clearResult(): void {
        if (this.resultLabel) this.resultLabel.string = '';
    }

}
```

## 5. 新增测试源码及测试结果

文件：`tools/verify/sweep-v2-hud.mjs`（147 行）。做法：复用 `bootstrap-check.mjs` 的 mock 搭法（先 tsc 编译、把 `cc` 劫持到 `cc-mock.cjs`），用真实 `GameBootstrap` 搭出最小场景驱动真实 `GameFlow` / `HudView`；mock 节点构造时 `active` 恒为 `true`，直接模拟“场景默认激活”的初始状态。失败时退出非零码。

```js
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
```

逐项结果（阿九独立复跑，`node tools/verify/sweep-v2-hud.mjs`，exit 0）：

```
  PASS ① 开局 RetryButton 隐藏
  PASS ② showLose 后 RetryButton 显示
  PASS ③-a showLevel 后 RetryButton 再次隐藏
  PASS ③-b showWin 后 RetryButton 显示
  PASS ④-a 重试按钮已接回调
  PASS ④-b retry() 后 RetryButton 隐藏
  PASS ④-c retry() 后结果文案已清掉
  PASS ⑤-a 开局隐藏时 showSprint 不显示按钮
  PASS ⑤-b 结算显示时 clearResult 不隐藏按钮
  PASS ⑤-c 结算显示时 showSprint 不隐藏按钮
  PASS ⑥ 缺 RetryButton 节点时 setRetryVisible 不抛错
sweep-v2-hud: 11 通过，0 失败
```

注：⑥ 执行时会打印 8 行 `[HudView] HUD 下缺子节点 xxx` warning——这是裸 HUD 实例故意缺子节点时的预期行为（方法内 guard 仍生效、不抛错），非失败。

## 6. 阶段 1–4 原有 687 项回归测试结果（阿九独立复跑）

`npm test`（原有三件套）：

| 文件 | 通过 / 失败 |
|---|---|
| `tools/verify/sweep.mjs` | 99 / 0 |
| `tools/verify/sweep-level1.mjs` | 46 / 0 |
| `tools/verify/bootstrap-check.mjs` | 35 / 0 |
| 小计 | **180 / 0** |

全部 `node tools/verify/sweep-v2-*.mjs`（除新建 hud 外）：

| 文件 | 通过 / 失败 |
|---|---|
| `sweep-v2-data.mjs` | 80 / 0 |
| `sweep-v2-flow-logic.mjs` | 45 / 0 |
| `sweep-v2-flow.mjs` | 201 / 0 |
| `sweep-v2-ground.mjs` | 42 / 0 |
| `sweep-v2-levelview.mjs` | 31 / 0 |
| `sweep-v2-stepper.mjs` | 108 / 0 |
| 小计 | **507 / 0** |

- 原有 687 项回归全过：180 + 507 = **687 / 0 失败**。
- 新测试 11 项全过。合计 **698 项全过，0 失败**。

## 7. TypeScript 检查和构建结果（阿九独立复跑）

- `npm run typecheck`（`tsc -p tools/typecheck/tsconfig.json --noEmit`）：无输出错误，**exit 0，0 错**。
- `npm run build`（`tsc -p tools/typecheck/tsconfig.json`）：无输出错误，**exit 0，0 错**，`tools/verify/dist/` 已按新代码重新生成。

## 8. 声明

- 实际修改的文件数量：**2 个**——`assets/scripts/components/HudView.ts`（修改，+9/−0 行）与 `tools/verify/sweep-v2-hud.mjs`（新建）。其余源码、场景、资源、物理参数、玩法逻辑、计划文档均未动；未提交 Git，未推 GitHub；未进入下一阶段。
- 实施与批准方案逐项一致：新增 `setRetryVisible(v)`；`showLevel` 调 `false`；`showWin` / `showLose` 调 `true`；未在 `onLoad` 里隐藏；`retry()` 本身行为不变（测试 ④-b/④-c 证实重试后按钮隐藏、结果文案清掉；羊回出生点逻辑仍由 `bootstrap-check` 覆盖）。
- 未验证项（须 Windows 端 Creator 预览确认）：真实场景里按钮是否默认激活、预览打开时中央是否无按钮、结算后按钮是否出现并可点——Node mock 不渲染 UI，这部分不在本次测试覆盖内。
