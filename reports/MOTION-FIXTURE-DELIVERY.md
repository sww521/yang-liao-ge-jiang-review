# YLJ-MOTION-VALIDATION-002 交付报告

- 任务：独立运动验证夹具编码（依据方案 R1.1 `72468c73f1708a6d2f90a3b7c0789c081747bfd7`）
- 性质：编码完成，E1 静态 + E2 自动化；**Creator E3 未授权未执行，物理行为全部 UNVERIFIED**；不判定 A/B/C 胜负，不定正式参数。
- 工程：`reports/YLJ-MOTION-FIXTURE/`（展开源码）+ `reports/yang-liao-ge-jiang-MOTION-FIXTURE.zip`
  （53243 字节，SHA256 `d52cdd38a9e3946fc7319d51598f6f8b26da151c7f2745678151fadba447ec0c`，
  60 条目，顶层文件夹；全新解压 SHA256SUMS 全 OK、E2/静态复跑通过）。

## 交付物对照
1. 独立工程完整源文件：YLJ-MOTION-FIXTURE/（15 脚本+meta、场景、package.json Creator 3.8.6）
2. ZIP：见上（大小/SHA256 已登记）
3. README/启动说明：YLJ-MOTION-FIXTURE/README.md
4. A/B/C 实现说明：reports/01（工程内）
5. T1–T10 实现清单：reports/02（含变体与队列规模）
6. Recorder 数据格式：reports/03
7. 自动化测试报告：reports/E2-LOG.txt（36/36 PASS，Node v24.22.1）
8. 静态检查报告：reports/STATIC-CHECK-LOG.txt（12/12 PASS）
9. API 能力核查：reports/04 + fixture/ApiProbe.ts（运行时探针，能力 UNVERIFIED）
10. 未验证清单：reports/04

## 关键设计
- 手动物理步进（autoSimulation=false + PhysicsSystem.step）使
  physicsStep/renderFrame/子步数 N 精确可记录；等价性 UNVERIFIED。
- A 每渲染帧覆写复刻 GreyboxMain:628，差异已登记（脚本输入、事件
  delta-v 一次施加后被覆写）；B 力驱动加速度+阻尼；C 状态机仲裁。
- 外力只发事件、唯一所有者处理；箱 STATIC/DYNAMIC+质量明示；
  平台 Kinematic 速度驱动梯形轨迹，禁瞬移，承载 UNVERIFIED。
- Gemini（用户当次点名，gemini-3.6-flash）：采纳子步数 N 记录框架与
  Kinematic 禁瞬移/关休眠要点；其 fixedUpdate/setKinematicTarget
  说法未核实，未作为已证实 API 写入，改由 ApiProbe 在 E3 核实。

## 边界确认
未访问/修改 YLJ-001，未修改 YLJ-006/B1/B2a/正式场景/Prefab/模型/动画；
未启动 Creator，未启动 B2b E3；未升级 OPEN/PROPOSED；夹具数值非正式参数。
完成后停止，等 ChatGPT 独立复审；E3 须用户另行明确授权。

## R1 修订（YLJ-MOTION-VALIDATION-002-R1，基线 870a30efef890171fbf8d53bd020508d564dc8a5）
六项：①E3 启动授权门（待机/Enter 启动/Space 暂停恢复/X 中止 ABORTED）；
②T4 wall45（yaw 共用变换、Geometry 法线穿透+线段隧道，运行时与 E2 同函数）；
③T7 platformY-vertical（竖直平台+竖直冲量/持续力，B/C 明确 vy，承载 UNVERIFIED）；
④C 转换日志五要素入 Recorder；⑤T10 FPS 每秒均值/最低/实际步频/子步分布；
⑥每轮独立保存+整批导出+容量显式告警+指标汇总（不可靠 UNVERIFIED）。
E2 53/53、静态 15/15（原 36 项全保留）；ZIP 61413 字节 SHA256
`e5152d0fb2e2ba2456d1001733cde12303a094787ab4ca7073963b94ba8840ec`，62 条目，
全新解压 SHA256SUMS 全 OK、E2/静态复跑通过。Gemini（用户当次点名，
gemini-3.6-flash，3.8 不可用降级）复核六项坑点，采纳中止不写 END、
共用变换、EMA 不替代、容量不静默吞等要点；未编造 API。
未启动 Creator/B2b E3，未改 YLJ-001/YLJ-006/B1/B2a，物理全部 UNVERIFIED。
