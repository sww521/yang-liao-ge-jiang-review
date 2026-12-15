# ylj006-preview-stop-probe

YLJ006-PREVIEW-STOP-PROBE-05 独立诊断编辑器扩展（Cocos Creator 3.8.6）。

只做一件事：通过 `contributions.messages` 声明监听
`scene:preview-stop`（候选，未证实存在）、`scene:ready`、`scene:close`，
收到后同步追加一行 JSON 到本扩展目录 `logs/probe-log.jsonl`。

不广播任何消息，不调用预览控制接口，不拦截工具栏，不写游戏工程。

安装、测试矩阵、卸载见同包 `INSTALL-AND-TEST.md` 与报告
`reports/YLJ006-PREVIEW-STOP-PROBE-05.md`。
