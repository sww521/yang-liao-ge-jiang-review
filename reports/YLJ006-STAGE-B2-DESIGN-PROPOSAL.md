# YLJ-006 阶段 B2 方案研究与设计

依据：根 AGENTS.md、11号纲领、B1方案/指南/E2/E3。基线 B1 `579f16cf`，E3部分验收不重测，B1冻结。本次只设计，未改任何工程文件。Gemini辅助第二意见（gemini-3.8-flash）+技能 game-visuals/physics-tuning/code-quality-gate 方法，意见不作审批。

## 核心目标/非目标
目标：让羊移动/跳跃/蓄力时有性格且听指挥。非目标：堆动画数、改物理、抢操作、第二位移。

## 价值排序
- 必须：普通移动步态（无步态滑行感最伤操控）、跳跃腾空姿态（与landing闭环）。
- 值得：耳尾次级微动（低成本生命感）、sprint（仅爆发/高速语义成立时）。
- 暂缓：charge（依赖蓄力玩法是否核心，未定前不做）、respawn/intro（非日常）。
- 不值得：带硬直前摇后摇、Root Motion位移。

注：现有GLB无walk/trot，步态需新资源单独报批；sprint/charge已有Clip可先隔离验证播放，不等于接入。

## B1/B2职责
B1 idle+landing冻结。B2只加移动/腾空/（条件）sprint-charge表现，控制器只读状态。

## 状态/触发
move→步态（速度匹配步幅防滑步）；jump-up/fall→腾空；burst高速→sprint；蓄力按住→charge（可随时打断）；落地→B1 landing。全部零输入锁、起跳/移动同帧打断。

## 职责分工/防护
物理唯一位移，动画Root零位移（沿用GLB实测方法逐Clip验轨道）；程序化bob在步态接入后关闭防双重；异常回退快照/阶段A，Clip缺失单项禁用不连播。

## 最小改动/包体
预期只动SheepAnimController+GreyboxMain状态喂入；新步态资源计包体，主包≤4M约束下评估分包。性能：单羊骨骼动画成本低，真机验证帧率。

## 测试
E2状态机断言（打断/回退/单次）；Creator七项式E3（移动步幅、腾空、sprint触发、V开关、物理回归、Console）；微信真机帧率/包体/触控。

## 风险/停止
滑步、双重挤压、状态残留、输入迟滞任一出现即停回B1。分阶段：先隔离验sprint/charge播放→步态资源方案报批→接入移动/腾空→E3。

状态图：idle↔move，idle/move→jump-up→fall→landing→idle，burst→sprint→move，charge→burst/idle（可打断）。
