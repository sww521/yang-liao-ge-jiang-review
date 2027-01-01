# YLJ-V10-SHEEP-ACTION-FINAL-IMPLEMENT-001 施工结果

执行者：阿九。基线仓库 HEAD：d422c61c0f9685c33195d0c7de623e0fc0a5b9ba。
隔离工程：sheep-v4-test（历史命名，内容为 V10 定稿羊；用户 2027-01-01 下午定稿 V10 并确认冻结）。
施工前已读：CURRENT-STATUS.md、AGENTS.md、reports/review-discipline/审查整改纪律V1.0.md、reports/技能与学习调用清单.md、11 号纲领（动作手感链路/重量感一致性/恢复再行动）。

## 基线核查（施工前记录）
- 新版动作代码：assets/scripts/SheepV4Bootstrap.ts，SHA256 e7fcd66da5deadf1b12f1e6e5eef3689c4b7aaa9d99b74df774769c09b3303ea
- V10 定稿 GLB（工程内 sheep-v4-animated.glb）：9c5ee0ca4b0ad48058c9789e18d02a21e6661cd9e2c218404a4c7e8558147e13，1,024,344 字节，单网格 16,444 顶点/24,044 面，无骨骼动画，自带木牌红绳
- V10 贴图 sheep_v10_basecolor.png：a2d599d249ddbc320191ac3decaf0252e5fbb7e3e47f879ea05f6f6c43024b26
- 场景 SheepV4.scene（灯光/Planar 影子/影子色）：3875443d014780d14cc88a6a1177b3fa09f75602780e9bebbe3a65cff4bd75f8
- 施工前实际参数：压扁 Y=0.75、X/Z=1.12、拉伸 Y=1.08、轴心 0.54 米（羊身偏移 -0.53，脚底离地 0.01）、翻转时长 1.15 秒、抬高 1.05、整圈 -360 度
- 动作入口：空格蓄力/松开飞出、1 呼吸、2 蓄力压扁循环、3 飞出旋转

## 参数对照（冻结值唯一验收基准）
| 参数 | 施工前 | 施工后 | 裁定值 |
|---|---|---|---|
| 压扁 Y | 0.75 | 0.72 | 0.72 |
| 压扁 X/Z | 1.12 | 1.12 | 1.12 |
| 松开拉伸 Y | 1.08 | 1.08 | 1.08 |
| 恢复 Y/X/Z | 1.00 | 1.00（结束精确复位） | 1.00 |
| 翻转轴心 | 0.54 米 | 0.53 米 | 0.53 米 |
| 翻转时长 | 1.15 秒 | 1.15 秒（不变） | 新版现有值 |
| 翻转抬高 | 1.05 | 1.05（不变） | — |

## 修改文件（仅 1 个）
- assets/scripts/SheepV4Bootstrap.ts（e7fcd66d… → e83f824d0513ee9c1ed8a18df200347270f5c17176fd1fc8f394993323b5b92d）
  - 冻结参数提为命名常量 SQUASH_Y/SQUASH_XZ/STRETCH_Y/PIVOT_Y/FLY_DURATION/FLY_LIFT，单一数据源；
  - 压扁系数 0.25→由 SQUASH_Y=0.72 导出；轴心 0.54→PIVOT_Y=0.53，羊身偏移 -PIVOT_Y，脚底世界 Y=0 贴地；
  - 新增 resetActionTransform：翻转完成与节点 onDisable 时精确恢复缩放 1/轴心基准/朝向，防中断残值；onDisable 同时清蓄力状态回呼吸模式。
- 全工程与基线逐文件 diff：仅此一文件不同（diff -rq 原始输出见报告附带记录）。模型/贴图/材质/灯光/场景/碰撞/物理零修改，资产哈希对照见 asset-hashes.md，全部一致。

## 测试（原始日志在本目录）
- 先红：test-before-red.log，检查器 exit 1，5 项 FAIL（压扁 Y=0.75、轴心 0.54、脚底离地 0.01、模拟最低点 0.75）。
- 后绿：test-after-green.log，22 项全 PASS exit 0。含：冻结参数解析、压扁/拉伸模拟峰值、翻转结束恢复、真实 16,444 顶点变换查不穿地（最小世界 Y=0.0001）、中断恢复、连续触发 5 次无累积、GLB 哈希。
- 五项负面：negative-tests.log + negative-logs/，真实注入副本逐项被检出（0.68 压扁 exit1、轴心 0 脚底 exit1 且穿地 -0.0815、时长 0.90 exit1、-350 度残值 exit1、缩放累积写法 exit1）。
- 类型检查：tsc 6.0.3 + 本地 cc 桩，exit 0（tscheck.log）。这是桩检查，不是 Creator 真实编译。
- 机器门禁：gate-check.sh exit 0（gate-check.log）。

## 视觉证据（Blender 离线渲染，非 Creator 实机）
- images/01~07：正常站立、压扁最低点、松开拉伸（翻转 18% 处）、恢复、翻转中段、翻转结束、连续动作后正常状态，同机位。
- images/keyframes-contact-sheet.png 对照板；action-sequence.mp4 连续序列（压扁 1.6 秒 + 翻转 1.15 秒，12fps 34 帧）。
- 渲染脚本 render_keyframes.py，变换公式与代码一致（轴心 0.53、压扁 0.72/1.12、拉伸 1.08）。
- 目视：压扁脚底贴地无气球感、拉伸短促、翻转绕身体中心、结束姿态稳定。最终手感以用户 Creator 实测为准。

## 技能调用账本
| 技能 | 实际用途 | 证据 |
|---|---|---|
| yang-game-feel | 挤压拉伸体积感、结束精确回静止值、重触发先停旧动效原则核对 | 参数与复位设计、test-after-green.log |
| yang-blender-rigging-animation | 轴心父节点层级/局部世界坐标核对（pivot 0.53 + 羊身 -0.53） | check_action.mjs 轴心与顶点检查 |
| myths-systematic-debugging | 轴心 0.54 与任务书 0.53 偏差定位到 pivot 基准值，非随机调参 | test-before-red.log |
| myths-tdd-workflow | 先写检查器跑红 5 项，再改代码转绿 | test-before-red/green.log |
| code-quality-gate | 验收表、状态生命周期（charging/actMode 设置清除）、负向测试 | 本报告、negative-tests.log |
| code-review-and-quality | diff 范围审查：仅 1 文件、冻结项外零改动 | code-diff.patch |
| cocos-creator / cocos-creator-mobile-game | Creator 3.8.6 工程结构核对、不手改 scene/meta、最小改动 | 工程 diff 仅脚本 |
| yang-blender-qa-render-check | 同机位关键帧对照、证据分级标注 | images/、action-sequence.mp4 |
| myths-verification-before-completion | AC 先行、完成前重跑全部验证 | 全部日志 |
| proof_of_work | 声称与证据逐项对应、未验证项明示 | 本报告结尾 |

## 检察官逐条核对表
1. 逐文件逐行查：SheepV4Bootstrap.ts 全文与 diff 逐行核对；全工程 diff -rq 仅此一文件不同。
2. 证据来源：参数=源码解析（E2）；不穿地=真实顶点变换模拟（E2）；视觉=Blender 离线渲染（E0/E1）；Creator 实机未验证（E3 UNVERIFIED）。
3. 失败分支追问：蓄力中切模式、翻转中切压扁、节点禁用——均绝对赋值或 resetActionTransform 复位，无残值路径。
4. 失败不被覆盖：红日志、负面日志独立保留，未被绿结果覆盖。
5. 失败向上传播：检查器任一 FAIL exit 1；动作异常不吞（无新增 try/catch）。
6. 异常二次抛错：新增代码无异常插值、无读 message；门禁「无异常插值」PASS。
7. 测试替身层级：检查器解析真实源码参数并模拟公式，证明参数与数学行为；不证明 Creator 运行时节点行为，E3 待实测。
8. 参数裁决依据：0.72/1.12/1.08/0.53 出自任务书冻结表；1.15 秒/1.05 抬高为新版现有值实测记录。
9. 状态完整生命周期：charging 由空格 down 设置、up/onDisable 清除；actMode 由按键设置、fly 完成/onDisable 回 breath；actT 模式切换清零。
10. 生产测试共用实现：检查器从生产源码解析常量模拟，未另写一套参数；渲染脚本公式与生产一致并标注。
机器门禁脚本退出码：0。

## 交付包
- sheep-v10-action-final-test.zip：851,130 字节，SHA256 157586ecea915cb3b3ce28ce65cbda3b8eb552e5bf326010f32b1e6fb0b938a8，顶层 sheep-v4-test/ 完整工程，打开场景点运行；1=呼吸 2=压扁 3=飞出旋转，按住空格蓄力松开飞出。
- 模型在 resources 分包；包体远低于主包限制。

## 结尾声明
- 已完成：冻结参数定点实施、复位防残值、自动化测试、五项负面、门禁、视觉证据、交付包。
- 测试通过：正向 22/22、负面 5/5 检出、门禁 exit 0、类型检查（桩）exit 0。
- 测试未通过：无。
- E2：自动化证据齐备，待 ChatGPT 独立复审判定，不自宣通过。
- E3：未真实验证（本机无 Creator），待用户 Windows Creator 3.8.6 实测。
- 未解决风险：Creator 运行时手感/帧率/真机颜色木牌字未验；呼吸模式缩放 ±0.018 为既有生命感表现，非动作残值。
- 可以进入 ChatGPT 独立复审：是。
- 需要用户 Creator 试玩：是，复审通过后。
- 未进正式工程，未替换正式羊，未关闭其他 OPEN。

## 证据复现闭环整改（YLJ-V10-SHEEP-ACTION-EVIDENCE-REPRODUCIBILITY-CLOSE-001）
基线 HEAD 65c61da78f231615f2ae0a987ac690435e257748。生产动作代码与 V10 资产零修改（脚本 SHA256 e83f824d…、GLB 9c5ee0ca…、贴图 a2d599d2…、ZIP 851130 字节 157586ec… 全部不变），未触碰正式工程。
1. 负面测试路径问题：原 negative_tests.sh 引用仓库外 project/、tests/、evidence/ 路径，无法从提交目录独立运行。已重写为自定位：从脚本目录找 ZIP 与 check_action.mjs，解压 ZIP 定位真实生产脚本与 GLB，注入五份错误副本逐项执行；前置失败直接 FAIL。本轮 5/5 DETECTED（negative-tests.log、negative-logs/）。
2. 机器门禁：新增 gate-check.sh 入仓，从头执行文件/冻结参数/ZIP一致性/正向22项/负面5项/TypeScript/日志非空检查，输出 gate-check.log 末尾 FINAL_EXIT_CODE=0；故障注入验证（副本改参数）门禁正确 exit 1。
3. TypeScript：原 tscheck.log 0 字节已补齐。Node v24.22.1、TypeScript 6.0.3、tscheck.sh + tscheck/tsconfig.json（镜像工程配置）+ tscheck/cc.d.ts 桩，exit_code=0；静态类型检查不等于 Creator 3.8.6 真实编译。
4. ZIP 一致性：package_integrity.sh 本轮实测字节/SHA256/unzip -t/解压 cmp 源码/GLB 哈希全 PASS（package-integrity.log/.md），ZIP 内脚本与仓库 SheepV4Bootstrap.after.ts 一致。
5. 全量回归本轮重跑：正向 22/22 PASS exit 0、负面 5/5、tscheck exit 0、门禁 FINAL_EXIT_CODE=0，未用历史日志冒充。
6. 证据等级：E2 自动化/静态/可复现检查齐备待 ChatGPT 独立复审；E3 未由 Creator 3.8.6 实测，不声称通过；正式集成待用户另行授权。
技能账本补充：code-quality-gate（验收表/红绿/反方故障注入）、myths-tdd-workflow（负测先检出）、myths-systematic-debugging（路径根因）、myths-verification-before-completion（全量重跑）、proof_of_work（日志字节哈希可复核）。

## 状态切换测试真实性收口（YLJ-V10-SHEEP-ACTION-E2-STATE-TRANSITION-TEST-CLOSE-001）
基线 HEAD 5d77e8c640c99e9c1647b57456d9e170c96dc75d。生产动作脚本与 V10 资产零修改，未触碰正式工程。
- 问题属实：原 check_action.mjs 三项状态测试用自写 frame() 模拟，未执行生产代码。已删除该模拟，三项改为源码结构验证并标注执行证据位置。
- 新增 state_test.mjs：真实加载生产脚本（仅移除 import/装饰器并注入 cc 最小桩，方法体原文执行），实际调用 onKey/codeAnim/onDisable，9 项断言全过（state-test.log）：fly 结束复位、onDisable 清理、压扁中途切 fly、charging 切三模式绝对赋值、连续触发 5 次无累积、squash 有界。方法与限制见 state-test-method.md。
- 新增 state_fault_tests.sh 五项状态故障注入（删 fly 复位/复位缩放 0.9/复位轴心 0.4/删 onDisable 复位/绝对赋值改累积）逐项真实检出，恢复原源码正向重新通过（state-fault-tests.log + state-fault-logs/）。
- gate-check.sh 已纳入状态测试与故障注入，全量回归：正向 22/22、参数负面 5/5、状态故障 5/5、tscheck exit 0、ZIP 一致性 PASS、门禁 FINAL_EXIT_CODE=0。
- E2 待 ChatGPT 重新裁定；E3 仍待用户 Creator 3.8.6 实测，不宣称通过，不进正式工程。

## 状态分支完整变换覆盖（YLJ-V10-SHEEP-ACTION-STATE-BRANCH-COVERAGE-CLOSE-001）
基线 5c8214bfd000f24ea25f26ee476c59d04f3e2cf9。生产脚本与 V10 资产零修改。
四分支污染 9,8,7 后九分量逐项按生产公式断言（36 分量+状态字段，总断言 49）；新增 sf6-sf10 分支故障注入共 10/10 检出；门禁硬校验断言计数，全量回归 FINAL_EXIT_CODE=0。Gemini 独立复审可提交（原文入仓），E2 待 ChatGPT 裁定，E3 待用户 Creator 实测。

## E3实测调整与定稿（2027-01-01 用户拍板）
待机去左右摇摆倾斜，呼吸周期约3秒 Y0.988~1.012 X/Z反向0.996~1.004 脚底固定；蓄力保留前倾8度绕前脚+轻压Y0.90/XZ1.04+满力轻抖（整身0.72深压久按头变形，用户否决）；按2平滑曲线压扁0.72。按2压扁用V11 morph形变、空格蓄力不用形变脸保持原样，用户定稿。最终包 1106938 字节 SHA256 7dca7d5b758781463b13b0153efa26c7691a32f310c95633f9fd65c580c0ef88，V11 GLB a3b03d4e10c11b0dc238c9f043c7c5e9fb3f0d2f2de1357eed805cb02204637b（贴图换回V10压缩版），门禁全量 FINAL_EXIT_CODE=0，E3用户实测通过。未进正式工程。
