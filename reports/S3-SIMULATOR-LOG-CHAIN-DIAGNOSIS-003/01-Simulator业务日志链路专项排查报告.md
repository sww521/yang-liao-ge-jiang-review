# YLJ-S3-SIMULATOR-LOG-CHAIN-DIAGNOSIS-003 专项排查报告
基线HEAD 9bf5ad640be69e40e8dcd9186b0088d9c6196ba5。只读排查，未改代码/ZIP/场景，未要求用户重跑。

## 两次运行对照
|运行|启动|录像|日志材料|[STAGE1]|
|---|---|---|---|---|
|一|2026-12-24 14:14:41|26667872字节/14.409秒|project.log文本回传，Simulator段bullet wasm/register/using bullet，止于XMLHttpRequest_finalize|无|
|二|2026-12-24 15:25:59|46942388字节/25.560秒|project.log文本5346字节（阿九本地保留原件文本），15:26:01段同上，止于XMLHttpRequest_finalize|无（grep计数0）|
两次同工程同探针同现象：Simulator启动、Bullet启用、紫地面；业务两行均缺失。Creator Console原始全文两次均未取得（只有折叠条目照片），project.log与Console是否同源无法由现有材料证明，二者均属同一次运行的时间戳一致（15:25:59启动、15:26:01日志）。

## 关键机制发现（官方文档）
Cocos官方预览文档明确：Simulator运行时，脚本日志以 cc.log 打印的日志与错误显示在Console面板（docs.cocos.com/creator/3.4/manual/en/editor/preview/index.html，3.1/4.0版同文）。Stage1Probe第7/15行用的是 console.log，不是引擎 log 接口。编辑器预览中console.log带[PreviewInEditor]进入Console已实测成立；Simulator是独立原生进程（日志含native simulator路径、V8、EGL），其JS console输出去向与编辑器不同，project.log只见原生DEBUG与引擎JS日志（bullet wasm/using bullet），业务console.log两次均未进入。
证据等级：官方文档为机制依据（E1文档级）；console.log在Simulator被丢弃/未转发为强推断（两次复现+文档口径），非直接源码级确认，标强推断不写已确认根因。

## 五种可能性判定
- 探针未执行：不支持。紫地面由探针创建（强推断），start()执行强推断。
- 探针执行但日志未进入当前采集通道：强推断成立（第7行在建地面前，地面出现即第7行已调用，日志未被采集）。
- 日志进入其他通道：可能（Simulator进程stdout/调试器devtools 5086端口，日志中Debugger listening有据），未取得该通道材料，UNVERIFIED。
- 碰撞回调没有触发：无法区分，接触本身UNVERIFIED。
- 回调触发但日志未采集：R7条件性假设，前提未确认。
R3更新：由待验证假设升级为有官方文档依据的强推断方向（cc.log vs console.log通道差异），仍非已确认根因。R7保持条件性假设。R8确认：Console全文与录像原件未入仓，归档缺口成立。

## 最小修正方案
优先采集层：下次运行（须批准）从Creator Console展开折叠条目复制全文，验证Console是否含[STAGE1]；零代码改动。若Console仍无，则备选探针改用引擎log接口（import {log} from 'cc'，两处console.log改log），须ChatGPT复审、用户批准、重打包更新哈希与M1/M2。预期：cc.log按官方文档进入Console。风险：改探针使冻结哈希失效，须重新核验；采集层方案无此风险。
最少验证：一次Simulator运行+Console全文复制即可区分采集问题与通道问题，不需重复相同测试多次。
E3-01至E3-07全部UNVERIFIED，阶段1未通过。
