# Windows 打开指南（零编程基础）

1. 解压 yang-liao-ge-jiang-level1-greybox.zip，得到同名文件夹。
2. 打开 Cocos Creator 3.8.6，点「打开项目/导入」，选这个文件夹，等导入完成。
3. 左侧资源管理器应看到 assets/scenes/Level1RingIsland 和 assets/scripts/GreyboxMain。
4. 项目设置里确认物理后端是 Bullet（不是 builtin）。
5. 双击 Level1RingIsland 打开正式主场景。左侧层级应看到
   Main Light、Main Camera、GreyboxRoot（下面有 Ground、Step1、Step2、
   Platform、CrateA、CrateB、Pillar、Sheep）。不用自己建场景、不用挂脚本。
6. 打开底部 Console，清空；点顶部 ▶ 预览。
7. 用 WASD/方向键移动羊，空格跳跃（按住空格不会连跳，松开再按才再跳）；
   羊应能在地面/台阶/平台上站立，贴墙时按空格不应起跳，相机跟随。
   Console 应出现 [YLJ006][RUN-BEGIN]、SCENE adopt、STATE/JUMP/LAND 日志。
8. 修复回归（跑 3 轮，每轮停预览→清 Console→再点 ▶）：
   ①连续前/后/左/右/斜向移动，羊头始终朝移动方向、不歪身不翻滚
   （日志 euler x/y/z 应恒为 0，BUILD 应含 angularFactor=(0, 0, 0) rotation=visualOnly）；②地面/Step1/Step2/Platform 顶站立；
   ③地面和平台上跳跃落地；④空中、贴墙按空格不能二段跳；
   ⑤往绿色大平台侧面走，应被挡住，不能钻到下面、不能翻倒卡死；⑥顶木箱。
   每轮先点顶部 ■ 停止预览（Console 应恰好出现一条与本轮 RUN-BEGIN 同一 runId 的
   [YLJ006][RUN-END]，且带 reason=onDisable 或 reason=onDestroy，不得重复），
   再截图 Console 尾部 + 复制 Console 全部日志存 txt
   （文件名带轮次），一起回传。
有红字报错原样截图回传，不要自己改代码。
9. 存储探针两轮测试（本版新增，只看日志）：第一轮点 ▶ 后 Console 应出现
   [STORAGE-PROBE] READ_EMPTY 或 READ_SUCCESS，随后 WRITE_SUCCESS 并带
   probeId 编号，记下该编号；点 ■ 停止，复制日志存 txt。
   第二轮清 Console 再点 ▶：若出现 READ_SUCCESS 且 raw=第一轮编号，
   说明跨轮存储可用；READ_EMPTY/READ_FAILED/WRITE_FAILED 原样保留。
   点 ■ 停止，复制第二轮日志，两轮一起回传。
10. RUN-END 方案 B 两轮测试（本版新增，只看日志）：第一轮点 ▶，
   Console 最前面应出现 [RUN-END-PROBE] READ_EMPTY 或 READ_SUCCESS，
   随后 RUN-BEGIN，记下本轮 runId；移动/跳跃/顶木箱后点 ■ 停止，
   复制日志存 txt。第二轮不清工程数据，清 Console 再点 ▶：看最前面
   [RUN-END-PROBE] READ 行，若 READ_SUCCESS 且 prevRunId=第一轮
   runId、prevReason 为 onDisable 或 onDestroy，说明第一轮停止时
   该回调执行到了；READ_EMPTY/READ_FAILED/WRITE_FAILED 原样保留。
   点 ■ 停止，复制第二轮日志，两轮一起回传，不改代码。
11. DIAG06 诊断测试（本版，探针05保持启用）：每轮记 runId 与停止时间，
    下一轮先看 Console 的 [DIAG06] READBACK 行再操作，不清工程数据。
    M0 两次：点 ▶，按一次 M 键，点 ■ 停止，再点 ▶ 读回，停止。
    M1 两次：点 ▶，等几秒，点 ■ 停止，再点 ▶ 读回，停止。
    M2 两次：点 ▶，点暂停，等几秒，点 ■ 停止，再点 ▶ 读回，停止。
    M3 一次：点 ▶，预览开着直接关 Creator，重开工程点 ▶ 读回，停止。
    M4 一次：点 ▶，点 ■ 停止，关工程，重开点 ▶ 读回，停止。
    每轮复制 Console 全部日志存 txt（文件名带 M 编号和轮次），
    另发探针05的 probe-log.jsonl。不要按两次 M，不要改代码。
