# 小溪三组对照（同机位同光照）
基线 HEAD：8b43141b2144c685e4fdc0a36d66010039d9121c（任务书基线；施工时远程 HEAD 已前进至 05b8c5b059ba3dc3d177448118858194f0210207，本轮只新增独立目录，不覆盖并发提交）。
工具：Blender 4.2.0（Linux 无头，Cycles CPU，Eevee 因缺 libEGL 不可用）、Node v24.22.1、Python3+PIL/numpy。证据等级 E0 文档/E1 离线生成/E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator，隔离工程已备好待用户 Windows 实测）。
对照图 images/sheet-creek-modes.png，视频 video/creek-flow-foam.mp4。
| 方案 | 弯道 | 绕石 | 泡沫 | 成本 |
|---|---|---|---|---|
| 普通 UV 滚动 | 直条纹穿弯道，方向错误 | 条纹直穿石头 | 无 | 1 采样 |
| Flow Map | 纹路随弯转向 | 石边纹路弯曲分流 | 无 | 2 采样+混合 |
| FlowMap+噪声+泡沫 | 同上+自然扰动 | 同上 | 石后下游漂移消散 | +噪声/泡沫采样+24 面片池 |
结论：Flow Map 是本任务 P0 且成立；普通 UV 只作基线对照，不建议正式使用。残余：泡沫片偏实偏平、河道边缘沙 rim 在 Blender 版不明显（Creator Effect 有 rim）、水色偏艳，须结合正式场景色调再调。
