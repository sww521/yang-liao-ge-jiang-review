# 检察官十条逐项核对 — YLJ-A8-VISUAL-SYSTEM-REBUILD-001 第一阶段

1. 逐文件逐行查（含适配器内部）：build_sample.py 五轮迭代逐项改、SceneTour.ts 自审发现 elapsed 滚动 bug 已修、audit/gate 脚本逐行核。查出：滚动时间用 frames*dt 错误、scene duration 70 与脚本 60 不一致、package 名旧 A8，均已改并留痕。
2. 证据来源真不真：宣传片原片哈希与任务书逐字一致；渲染为本机 Blender Cycles 真实输出（logs/build-*.log）；GLB 独立解析非自报；Gemini 输入为真实画面文件。Blender 图未冒充 Creator，E3 标 UNVERIFIED。
3. 每个失败分支追问然后呢：Creator 加载失败写日志 LOAD FAILED 且不销毁旧岛（先加载成功才销毁）；日志下载 try/catch；审计失败 exit1；门禁失败 exit1。
4. 失败状态不被后续成功覆盖：Gemini 步审「必须先改」原文保留，整改后终审另文件，不覆盖；渲染迭代旧日志保留。
5. 失败向上传播到状态层：门禁任一 FAIL 整体 FAIL；审计 problems 非空 exit1；任务状态只报「已完成、待验收」不自宣通过。
6. 异常处理不二次抛错：SceneTour tilingOffset 设置 try/catch 空处理；downloadLog catch 只记 console。
7. 测试替身层级：无替身冒充；审计直接解析交付 GLB 本体，故障注入打在真实文件副本上（损坏 magic/羊残留/缺渲染图均变红，logs/fault-injection.txt）。
8. 参数裁决依据：AC1-AC10 施工前冻结；A/B 饱和密度为任务书定义；光照参数经 Gemini 步审整改定版并记录；无候选值冒充生产（样板不进正式工程）。
9. 状态生命周期：A/B 切换先加载后销毁旧岛、fallsMats 每切换重收集、巡游 t/frames 重置键 R、elapsed 独立累计不清零滚动；正式工程状态零触碰。
10. 生产测试共用实现：审计/门禁脚本即交付脚本本身，Creator 包内 GLB 与 assets/ GLB 哈希一致（logs/creator-audit.txt），无手动重写回调冒充组装。

自查发现并已修：顶点色线性空间发白、瀑布被坡挡、泡沫盘 stepping-stone、前景沙地过量、Standard 过饱和回调、岩石棱角、瀑布飞溅不足、SceneTour 滚动 bug、duration 不一致。未查出/未验证：Creator 真机一致性、微信真机、玩家感受——如实标 UNVERIFIED，不编造。
