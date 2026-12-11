# 运行时接线说明（线 B 提案，未实施）

- 日期：2026-12-11；状态：**只写方案，不实施**。
- 前置条件（缺一不可）：① ChatGPT 审核通过；② 用户明确批准；③ 29 个 Prefab
  已在 Windows 建好并通过关闭重开验证（见扩展 checklist）；④ 线 A 的最小
  修正方案已裁决（终点旗三角旗、弹簧底座、浮岛 B/C 交叠、远山/天空方案、
  G1 接缝、羊脸可读性、下方空天——接线只按裁决后的数据接，不替裁决）。
- 批准前：**不得改 `scene3d-layout.ts`、不得改 `LevelView.ts`、不得改
  `first-level.ts`、不得改 `GameFlow.ts`**。游戏继续跑灰盒 + 已有 17 实例
  （待 Prefab 建好后经现有 `upgradeToModels` 替换）。
- 接线模块：`level1-assembly-layout.ts`（本目录，236 行，纯函数，`tsc --noEmit`
  通过；另在 /tmp  scratch 编译 + 运行时冒烟验证：props 9、backdrop 22、
  decor 40、合计 71，星星 centerOrigin=true，弹簧 y=40）。

## 一、往 `scene3d-layout.ts` 加什么（只加，不改现有行）

1. 文件头注释追加：新增 21 条路径与三组摆放函数的来源
   （`level1-assembly-layout.ts`，数据来自 `level1-layout-v2-corrected.json`）。
2. `LEVEL1_MODEL_PATHS` 追加 21 条（与 `level1-assembly-layout.ts` 的
   `LEVEL1_PROP_PATHS` 逐字一致）：
   `stone-pillar-n1`、`spring-n2`、`finish-flag-n3-v2`、`star-n4`、`checkpoint-n5`、
   `mountain-near`、`mountain-mid`、`mountain-far`、`cloud-small`、
   `cloud-medium`、`cloud-large`、`grass-tuft-a`、`grass-tuft-b`、
   `flower-daisy`、`flower-yellow`、`clover`、`mushroom-v2`、`rock-a`、`rock-b`、
   `tree-round`、`tree-pine`（路径均为 `level1/<名>`）。
3. 文件末尾追加：
   ```ts
   import { assemblyPlacements } from './level1-assembly-layout';
   export { assemblyPlacements };
   ```
   （`level1-assembly-layout.ts` 本身不 import Cocos，可直接 import。
   `propPlacements(level)` / `backdropPlacements()` / `decorPlacements()`
   各自也可单独 import，供测试用。）
4. 不改：`terrainModelPlacements` / `floaterModelPlacements` /
   `crateModelPlacement` / `levelModelPlacements` 的任何一行；
   `BACKDROP_SPEC` 与 `PENDING_PROP_MODELS` 的原文保留（接线后在注释里
   追加“已接线，见 level1-assembly-layout.ts”一行，不删原文）。

## 二、往 `LevelView.ts` 加什么（只加分支，不改现有逻辑）

1. 新增私有字段（放在现有字段区之后）：
   ```ts
   /** 新增模型实例引用：弹簧 / 星星 / 检查点 / 终点旗（hideStar、弹簧压缩用） */
   private springNodes: Node[] = [];
   private checkpointNodes: Node[] = [];
   private flagNodes: Node[] = [];
   /** 背景与装饰的可选父节点（可选项，默认不建也能跑；见 §三） */
   private backdropRoot: Node | null = null;
   private decorRoot: Node | null = null;
   ```
2. `build()` 里 `this.upgradeToModels()` 调用之前（灰盒建完之后），在
   `this.built` 清理处同步清理新增字段（与现有 `this.crateNodes.clear()` 等
   同一行区域）：
   ```ts
   this.springNodes = [];
   this.checkpointNodes = [];
   this.flagNodes = [];
   ```
   （`backdropRoot` / `decorRoot` 若建了，随 `this.built` 一起销毁；不建则
   保持 null。）
3. `upgradeToModels()` 末尾追加三个分支（照现有模式抄，不改现有循环）：
   ```ts
   for (const p of assemblyPlacements(this.level)) {
       loadModelNode(
           { path: p.path, name: p.id, x: p.x, y: p.y, scale: MODEL_SCALE * p.scale },
           (inst) => {
               if (!inst) return; // 加载失败：灰盒保留（星星/旗/弹簧/石柱/检查点仍有灰盒）
               if (seq !== this.buildSeq) { inst.destroy(); return; }
               this.swapGreyBoxForAssemblyProp(p, inst);
           },
       );
   }
   ```
   注意：`loadModelNode` 的 `req` 没有 z 字段——背景实例的 depth（-300…
   -1500）须先确认 `primitive-factory.ts` 的 `ModelLoadRequest` 是否支持
   `z`（现有代码 `req.z ?? 0` 已支持，见 `loadModelNode` 第 163 行）。
   若 `z` 不支持，接线时只加 `z` 字段的透传，不改加载逻辑。
   星星实例：`p.y` 是中心高度（centerOrigin=true），直接传 `y`，不做
   底面换算；其余实例 `y` 是底面高度，与现有 `bottomY` 同一口径。
4. 新增私有方法 `swapGreyBoxForAssemblyProp(p, inst)`（照
   `swapGreyBoxForModel` 的写法抄）：
   - `propKind === 'star'`：销毁现有 `this.starNode`（金色球），把模型实例
     挂到同一父节点，`this.starNode = inst`；`hideStar()` 不改，继续生效。
     若 `this.starNode` 已不在树上，销毁实例、不换（与现有地形分支同一
     防御）。
   - `propKind === 'flag'`：销毁现有旗杆 + 旗面两个灰盒节点（`flag-pole` /
     `flag-cloth`，须先按名找到——build 时它们被 push 进 `this.built`，
     接线时在 `build()` 里把这两个节点记入新字段 `flagGreyNodes`，或按名
     从 `this.built` 里找；两种写法选一种，写进接线实施记录），把模型实例
     挂上，记入 `this.flagNodes`。
   - `propKind === 'spring'`：销毁现有弹簧灰盒（底座 + 线圈两个节点，
     同上记引用或按名找），把模型实例挂上，记入 `this.springNodes`；
     弹簧压缩动画（scaleY 0.35–0.5）**本线不做**，只留引用给以后。
   - `propKind === 'stone'`：销毁现有石柱灰盒（`mechanism-stone`），挂上模型。
   - `propKind === 'checkpoint'`：检查点灰盒不存在（LevelView 现无检查点
     灰盒）——模型实例直接挂到 LevelRoot 下，记入 `this.checkpointNodes`；
     不销毁任何节点。
   - `kind === 'backdrop'`：直接挂到 `backdropRoot`（若建）或 LevelRoot，
     不销毁任何节点（背景无灰盒可替）。
   - `kind === 'decor'`：直接挂到 `decorRoot`（若建）或 LevelRoot，
     不销毁任何节点（装饰无灰盒可替）。
   - 每个分支挂上后 `this.modelSwapped += 1`（沿用现有只读计数）。
   - 灰盒已不在树上时销毁实例、不换（与现有方法同一防御）。
5. 不改：`build()` 的灰盒生成、`buildMechanism`、`swapGreyBoxForModel`、
   `syncFloaters`、`hideCrate`、`hideStar`、`modelNodeName` 的任何一行；
   浮岛 B 永远不换模型（`floaterModelPlacements` 已排除 amp > 0）；
   弹簧触发、木箱破碎、星星收集、检查点、终点判定的逻辑一行不改。

## 三、两个可选父节点（BackdropRoot / DecorRoot）

- 默认：不建。背景与装饰实例直接挂 LevelRoot，与现有地形模型实例同一
  做法；游戏能跑，Hierarchy 里多 62 个节点。
- 可选：建。`build()` 里新建两个空节点挂 LevelRoot 下（`build()` 重建时
  随 `this.built` 销毁），背景挂 BackdropRoot、装饰挂 DecorRoot；只为
  Hierarchy 清晰与一键隐藏调试，不参与玩法、不参与碰撞、不影响 Draw Call。
- 裁决：由 ChatGPT 定是否建；接线实施时二选一写进实施记录，不得两种都写。

## 四、接线后的验证（Windows 实机，逐项打勾）

- [ ] `npm run build` 与类型检查通过（改源码后先 build 再测，否则测的是旧代码）。
- [ ] 第一关跑起来：地形/浮岛/木箱 17 实例已换模型（现有分支），新增 71 实例
      按 layout 位置出现；缺任一 Prefab 时对应位置是灰盒（或空地，检查点/
      背景/装饰无灰盒），Console 有 `[primitive-factory] 模型加载失败` 日志。
- [ ] 木箱破碎：`hideCrate` 仍隐藏对应木箱模型（不是灰盒）。
- [ ] 星星收集：`hideStar` 仍隐藏星星模型；收集判定仍用 `star.radius`。
- [ ] 弹簧：踩弹簧仍弹起（触发逻辑未动）；弹簧模型按布局 v2 呈现
      （visual_offset_logic_y=20，底座盘落在地面顶面；逻辑 y 仍是 40）；偏移由
      扩展组装还是接线分支落实，待线 B 方案定，验证时如实记录。
- [ ] 浮岛 B 仍是灰盒，随 `syncFloaters` 移动；B/C 交叠如实可见（不得修数据）。
- [ ] 终点旗：旗模型立于旗丘顶；形状核对已定纯红三角旗（线 A 已交付 v2 三角旗
      finish-flag-n3-v2，待 ChatGPT 审核），验证时如实记录。
- [ ] 背景/装饰不遮挡羊、木箱、浮岛、抛物线（逐个目视；挡了只移装饰实例）。
- [ ] 完整一局试玩 + 四区截图 + 羊近/中/远三档截图（对照 7 张样板图，见设计
      文档 §11；图 7 脸部可读性档不得写成已证明）。
- [ ] M1（Draw Call）/ M2（包体）/ M3（4MB 规则）实测填值，不得用 Linux 估算冒充。

## 五、回退（接线后出问题）

- 单个新模型有问题：删掉该 GLB（或该 Prefab），该位置回退灰盒（检查点/
  背景/装饰无灰盒，回退为空地）；游戏逻辑零影响。
- 接线代码有问题：按实施前的备份恢复 `scene3d-layout.ts` 与 `LevelView.ts`
  （接线实施前必须先备份，备份路径写进实施记录）；恢复后游戏回退到
  接线前状态（灰盒 + 17 实例模型）。
- 全部新美术有问题：删掉 `assets/resources/level1/` 下所有新 GLB，场景
  自动回退全灰盒；游戏逻辑零影响。
