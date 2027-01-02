# Creator E3 复测
原 E3（2027-01-02 用户实测）数据与截图在 evidence/creator-e3/，结论技术链路通、视觉未通过。
本轮整改后 Creator 复测待用户 Windows 执行（阿九 Linux 无 Creator，不冒充）。复测包 project/forest-lod-water-flow，步骤见 README.md。复测项：1 森林叶色+推镜切换，2 瀑布绿线/池面，3 小溪 Q/W/E 水色岸边泡沫，4 全景 DrawCall，B 日志回传。
状态统一：E3 原轮已完成、本轮复测待用户；E4 微信 UNVERIFIED；E5 真机/玩家 UNVERIFIED；FPS 约 59 为编辑器预览上限。

## 复测结果（2027-01-02 15:54 用户 Creator 3.8.6 实测，v3 包）
截图 evidence/creator-e3-retest/01-05，日志 log.txt。
- 森林：FPS59 DrawCall66 Triangle154815 Renderer1.93ms。叶色绿色，灰白消除；个别远树偏黑（LOD3）。
- 近景：59/56/167990。叶团块碎片感残余。
- 瀑布：59/28/89790（原 109）。顶部绿线消除；岩石棕褐棱面残余；池面三层+涟漪，仍偏圆盘。
- 小溪：59/41/88914（原 Q143/W143/E167）。Creator 中水色仍偏淡、岸边平，Effect 加深未达预期，如实登记。
- 全景：59/88/123546（原 182）。DrawCall 实测降 52%。
- 过程缺陷：v1 报红 COLOR_1 不支持、条带水流反向，用户抓出后 v3 修复；门禁已补属性白名单与滚动方向检查。
E3 复测完成；视觉裁决归用户；E4/E5 UNVERIFIED。
