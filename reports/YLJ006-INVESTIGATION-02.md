# YLJ006-INVESTIGATION-02 只读调查报告

基线 Commit `85a9922d`；工程 `yang-liao-ge-jiang-level1-greybox`。本轮只读，未修改任何源码/场景/资源/物理参数，未重新打包，未进入 YLJ-001/002/003 与冻结 C11/C12。证据等级逐项标注：静态源码确认／资源数据确认／数学计算推导／Creator 实测确认／尚未验证。

## 节点层级（静态源码确认，GreyboxMain.ts:181-193；场景文件资源数据确认）

```
Level1RingIsland (scene)
└─ GreyboxRoot (GreyboxMain 组件)
   ├─ Ground/Step1/Step2/Platform/CrateA/CrateB/Pillar (Static)
   └─ Sheep (刚体节点: CapsuleCollider + RigidBody DYNAMIC, mass=5)
      └─ sheep-visual (朝向 facing + bob + squash, 无碰撞)
         ├─ body  pos(0,0.05,0)    mesh 0.72×0.62×0.95
         ├─ head  pos(0,0.32,-0.58) mesh 0.42×0.42×0.42
         └─ ear×2 pos(±0.3,0.48,-0.5) mesh 0.22×0.10×0.16
```
无正式羊模型/骨骼/AnimationClip（静态确认，文件头注释与工程目录均无此类资源）；所谓“羊角/四肢/尾部”不存在，视觉件仅 body/head/ear 盒体。

## A. 视觉包围盒 vs 胶囊（数学计算推导，源数值静态确认 L24,170-171,182-193）

胶囊：半径 0.35、圆柱高 0.6、总高 1.3m，中心=Sheep 原点，X/Z 半径 ±0.35，Y ±0.65。
视觉整体 AABB（visual 局部，未 squash）：X ±0.41（宽 0.82）、Y -0.26~0.53、Z -0.79~+0.475（长 1.265）。

| 部位 | 超出胶囊 | 量 |
|---|---|---|
| head 前端 z=-0.79 | 前方 | 0.44m |
| ear 前端 z=-0.58 / 外侧 x=±0.41 | 前/侧 | 0.23m / 0.06m |
| body 前后 z=±0.475 / 侧 x=±0.36 | 前后/侧 | 0.125m / 0.01m |
| 顶部 y=0.53、底部 y=-0.26 | 未超出（胶囊 ±0.65） | — |

结论：视觉模型长于胶囊直径是穿插观感主因（置信高，数学推导+截图 Creator 实测确认现象）；胶囊尺寸本身与站立/跳跃实测一致，不认定“胶囊不足”；无局部偏移异常，偏移即设计值（head 前置 -0.58）；模型前方=-Z 与程序 facing 定义一致（L244-246）；无动画包围盒变化（无骨骼动画），仅 squash/bob（见 C）。旋转中心：胶囊中心=Sheep 原点，visual 原点同点，但视觉几何重心偏前（head），贴墙时前端先入墙。

## B. 朝向不一致

- 刚体朝向链：`angularFactor=(0,1,0)`（L178，buildWorld 初始化时设置）冻结 X/Z、Y 自由；无代码写刚体 Y 旋转，Y 角只由碰撞接触力矩改变（Creator 实测：euler x/z 951 条全 0，y 在 -113.4~136.3 累积——实测确认）。
- 视觉朝向链：`facing` 由输入方向 atan2 计算（L246-249）、平滑后 `visual.setRotationFromEuler(0,facing,0)`（L250），每帧执行。
- 冲突条件：visual 是 Sheep 子节点，世界朝向 = 刚体 Y × visual facing 叠加；刚体 Y 被碰撞扭转后，即使 facing 正确，羊身仍偏离移动方向，表现为歪着/斜着走（置信高）。移动向量为世界轴向（L241 setLinearVelocity），速度本身轴向（实测确认），故“非直线”是朝向观感而非速度方向。单一脚本控制，无多脚本冲突；坐标空间统一世界系。
- 候选 A 冻结全部旋转 `angularFactor=(0,0,0)`、朝向只由 visual：根除叠加，风险低；木箱交互靠线速度不受影响；须实测确认 Bullet 接受全零因子且不影响接触求解。
- 候选 B 保留刚体 Y、统一控制链（facing 改写刚体、visual 不转）：保留物理转向真实感，但每帧写刚体旋转与物理求解冲突风险高、易抖动/穿插，复杂度大。
- 本轮不选方案、不改代码，待授权。

## C. squash（静态确认 L267-269）

改 visual 子节点缩放，不改刚体/碰撞：landSquash 峰值 1 时 squash=0.75，scale=(min(1.25,1/√0.75)=1.155, stretch×0.75, 1)。X 放大 15.5% 使视觉 X 半宽 0.41→0.473（数学推导），Z 不变，横向压扁不对称、贴墙瞬间加重侧向穿插观感；恢复 landSquash 以 6/s 衰减（L264），约 0.17s。bob 改 visual Y 位置（L268，move 振幅 0.08）。无动画系统同时改缩放；与朝向同在 update 内顺序执行（先 facing L250 后 squash L269），无执行顺序冲突，但缩放轴随 visual 朝向旋转，压扁方向随 facing 变化。

## D. RUN-END 缺失

RUN-BEGIN 在 onLoad L58；RUN-END 在 onDestroy L70（同 runId 经 log() 输出）。实测日志 3 条 BEGIN、0 条 RUN-END（Creator 实测确认，日志文件核对）。可能原因（尚未验证，需下轮实测区分）：①停止预览时组件 onDestroy 未触发或触发后 Console 已清空/日志未复制完整；②用户复制日志时未先点 ■ 停止（指南已补此步）；③预览以关闭窗口/刷新方式结束，销毁回调不保证执行。最小风险建议：下轮严格“点 ■→确认 RUN-END→再复制”；若仍缺失，再考虑 onDisable 补打或心跳末行标记（均须另行授权改代码）。

## 候选修复比较（待授权，不实施）

| 方案 | 内容 | 风险/影响 |
|---|---|---|
| A1 | angularFactor=(0,0,0) | 低；须实测木箱/贴墙 |
| A2 | 视觉件收进胶囊（head 前移减小、body 长≤0.7） | 低；羊变小观感，正式模型阶段再定 |
| A3 | squash X/Z 对称缩放 | 低；手感微变 |
| B | 刚体 Y 统一朝向链 | 高；与物理求解冲突 |

## 未确定事项
RUN-END 缺失确切原因；瞬时小侵入（TICK 2 秒采样不能完全排除）；全零 angularFactor 的 Bullet 行为；正式羊模型包围盒（资源缺失）。

## 工程未修改证明
本轮仅新增本报告（hidden_files + Review 副本 `reports/YLJ006-INVESTIGATION-02.md`）；工程目录文件未触碰，ZIP 未重新打包。本地 Review 副本非 git 仓库，Git 状态以推送 Commit 文件清单为准（待批准推送后核对）。
