# YLJ-006 羊模型动画闭环隔离诊断报告

- 日期：2026-12-15
- 审查基线：Commit `1b564548`（任务书指定；本报告未推送，推送 Commit 以仓库 HEAD 为准）
- 范围：YLJ-006 第一关隔离灰盒 + 历史蓬松羊 v2 资源证据。只读诊断，未实施修复，未启动 Creator。
- RUN-END 继续 UNVERIFIED（与本诊断无关，不改判）。

## 1. 结论先说

**YLJ-006 当前不是"羊模型能显示但动画不播"，而是正式羊模型根本未接入本工程。** 工程内无 GLB、无运行时 Prefab、无 SkeletalAnimation、无 AnimationClip；主角是盒体占位（body/head/ear 程序化 squash/bob）。因此动画闭环在 YLJ-006 内是"未建立"，不是"已建立但播放失败"。

历史故障（测试工程，非 YLJ-006）已闭环：`fluffy-sheep-runtime.prefab` 的 `SkeletalAnimation._clips[5]`（intro）曾为 null，onLoad 只建 5 个 State；2026-12-09 恢复引用后用户 Windows Creator 3.8.6 实测：Clips 第 6 槽显示 intro、真实第一关场景运行、羊有动作、Console 不再报 intro State 不存在。GLB 与 .meta 从未损坏。

所以下一步不是再查"为什么不播"，而是经授权后把已验证资源以隔离方式接入 YLJ-006，并逐动画验收状态切换与生命感。

## 2. 当前工程真实状态（E1 静态核对）

| 项 | 证据 |
|---|---|
| GreyboxMain.ts SHA256 | `a8e245929d492b01a4a21b7615210962a496b6fb2f6352cfab582cde39361c6b`（与基线一致，未改） |
| 工程 ZIP | `yang-liao-ge-jiang-level1-greybox.zip` 80395 字节，SHA256 `7ce887dc076cb70caf2278d246e0228638dd96f72f11f201d5b1dd85ac62d0e6`，41 条目（归属已核验） |
| 羊视觉 | GreyboxMain.ts L8 注释明示占位；L473-482 建 sheep-visual/body/head/ear 盒体 MeshRenderer；无模型加载代码、无 SHEEP_MODEL_PATH |
| 物理 | 胶囊 r=0.35、cylH=0.6、mass=5、angularFactor=(0,0,0)、visual 独占朝向（B-A 已 E3 通过，不动） |
| 场景 | Level1RingIsland.scene 无模型节点引用 |

## 3. 历史资源核验（E1 实算 + 历史 E3）

### 3.1 GLB
`fluffy-sheep-v2.glb` 415784 字节，SHA256 `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d`。二进制解析：29 meshes、40 nodes、1 skin、5 materials、6 animations，每动画 27 channels/27 samplers。骨骼节点含 Ear_L/R、Head、Body、Leg_FL/FR/BL/BR、Root。GLB 完好。

### 3.2 六动画逐项表
| # | Clip（裸名=State 名） | gltfIndex | 子资源后缀 | 历史 Prefab 引用 | 用途/循环建议 |
|---|---|---|---|---|---|
| 0 | idle | 0 | @1f586 | 正常（亦为 defaultClip） | 待机，循环 |
| 1 | charge | 1 | @3d705 | 正常 | 蓄力，循环或保持末帧（待实测） |
| 2 | sprint | 2 | @74d9e | 正常 | 冲刺/奔跑，循环 |
| 3 | landing | 3 | @f9b45 | 正常 | 落地，单次后回 idle/sprint |
| 4 | respawn_sheepish | 4 | @a272c | 正常 | 失败/重生，单次 |
| 5 | intro | 5 | @c11c5 | **曾为 null，已恢复** | 登场，单次 1.5s 后回 idle |

主 UUID `c80d0a86-e394-4b33-8186-497ce73575ae`。`.animation` 只是编辑器资产库类型后缀，运行时 State 名 = clip.name 裸名；加后缀查询必然失败（2026-12-08 已证伪后缀推断，不得改代码加后缀）。

### 3.3 Prefab / SkeletalAnimation（修复版文件实算）
修复版 `fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab` 89768 字节，SHA256 `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`。对象 [169] 为 cc.SkeletalAnimation：_clips 六项齐全（上表后缀顺序）、_defaultClip=idle、playOnLoad=false。修复版与修复前只差 1 处（_clips[5] null→intro）。meta 42 subMetas 完整、intro imported=true、span 0–1.5、wrapMode 2。

### 3.4 已排除假设
名字后缀、时序竞态（延迟 1 秒复查一致）、GLB 损坏、meta 丢记录——全部有证据排除。资源管理器不显示 intro.animation 的具体原因未定论（面板未刷新或 Library 缺 cconb），不影响修复结论，列 UNVERIFIED。

## 4. 闭环逐环判定
| 环节 | 状态 |
|---|---|
| 资源加载→Prefab 实例化 | 历史测试工程 E3 通过；YLJ-006 未接入 |
| SkeletalAnimation 获取→Clip 注册→State 查找 | 历史：5 State 时 intro 失败根因已明；修复后六槽齐全、用户实测有动作、无报错 |
| 播放/循环/单次 | intro/idle 有实测；charge/sprint/landing/respawn 逐个播放与 wrap 模式无当前完整 E3 记录 |
| 状态切换（移动/跳跃/落地/蓄力/冲刺） | 未验证；YLJ-006 无动画控制代码 |
| 生命感 | 用户原话（2026-12-10/11）："羊蹦跳不自然，太呆板，不蹦跳的时候就站着不动，不跳不跑像个死物"——须作为验收标准，不得写成助理自发提议 |
| 模型与胶囊/朝向适配 | 未验证；正式体型由产品美术决定，不继承灰盒尺寸、不为迁就胶囊大幅缩小 |

## 5. 问题清单（按严重度）
1. **高**：YLJ-006 无正式模型与动画系统，阶段1基础技术闭环未完成，阻断主角体验验收与阶段3整合（不阻断机关物理隔离研究）。
2. **中**：六动画逐个播放/wrap/切换/速度匹配无完整 E3；接入时若直接套旧 SheepView 逻辑，须先核对触发条件与当前 D1 操作基线（顶撞自动触发、犟住、爆发）是否一致，数值未冻结不得擅填。
3. **中**：模型缩放（历史常量 60.71）、朝向轴、脚底对齐胶囊底、visual 节点挂载层级均须隔离实测，不得凭历史数值直接套。
4. **低**：intro 子资源编辑器不显示原因 UNVERIFIED；接入后以运行时 clips/_nameToState keys 打印为证，不靠面板目测。

## 6. 最小风险修复/接入方案（待授权，不实施）
1. 隔离副本接入：GLB+meta+修复版 Prefab 原样进 YLJ-006 独立目录，不改 UUID/Clip 名/骨骼；GreyboxMain 只加模型挂载与动画驱动小段，保留盒体占位可回退开关。
2. 运行时打印 clips 长度与 State keys，断言六裸名齐全；逐动画 play 验收（循环/单次/回 idle）。
3. 状态映射：idle 待机、sprint 移动、charge 蓄力、landing 落地单次、intro 开局单次、respawn_sheepish 重生单次；优先级 landing/intro/respawn 高于 sprint/idle，动画不反向控制物理。
4. 适配验证：缩放/朝向/脚底/胶囊贴合、移动跳跃落地回归、B-A 旋转冻结不回归、相机取景。
5. 生命感验收：对照用户原话与《羊羊大师》参考，待机呼吸/耳尾、奔跑身体起伏、落地缓冲逐项看视频判定。
回滚：移除模型目录与挂载代码即回盒体占位，物理与场景不动。

## 7. Creator 后续实测步骤（授权后）
新包解压新文件夹→选 Level1RingIsland→▶：看 Console 六 State 打印、无 State 不存在报错；站立 idle、移动 sprint、跳跃落地 landing、开局 intro；录屏发回按视频判定。微信真机 E4 另行授权。

## 8. 未修改确认
本轮只新增本报告；未改任何 .ts/.scene/.prefab/.glb/.meta，未启动 Creator，未清 localStorage，未碰 YLJ-001/C11/C12/历史证据。待 ChatGPT 审查，未经授权不实施接入。
