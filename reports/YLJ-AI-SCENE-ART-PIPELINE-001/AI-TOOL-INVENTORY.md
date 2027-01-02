# AI 工具与免费软件盘点（2027-01-02 实查）

## 本轮真实使用
| 工具 | 访问方式 | 费用/额度 | 产出格式 | 本轮结果 |
|---|---|---|---|---|
| 硅基流动 Kolors（Kwai-Kolors/Kolors） | custom.siliconflow 连接器，api.siliconflow.cn /v1/images/generations | 零价模型（2026-12-13 官方免费名单含 Kolors），本轮 4 张未扣费 | PNG 1024x1024，带"AI生成"小水印 | 树/岩石/灌木概念图+草地纹理，质量可用；水印靠裁切避开 |
| TokenHub hy-3d-3.6-flash（19 个视觉模型之一） | custom.tokenhub 连接器，tokenhub.tencentmaas.com /v1/api/3d/submit | 免费体验包 500 积分（有效期一年），本轮 3 件各耗 25 积分，未开后付费 | GLB/OBJ/MTL/ZIP，带贴图与 UV | 树/岩石/灌木三件完成，约 2 分钟/件，原始约 20 万三角面/件 |
| Blender 4.2.0 | 本机 ~/workspace/tools/blender | 免费开源 | GLB 导出 | 检查、减面（Decimate）、归一化、组装、Cycles 渲染均完成 |
| Cocos Creator 3.8.6 | 用户 Windows | 免费 | 隔离工程 | 本机 Linux 无 Creator，E3 待用户实测 |

## 19 个 TokenHub 视觉模型状态
12 月 30 日领取 19 个免费体验包（含 Hy3D 3.6、3.6-flash 各 500 积分、纹理/拓扑/绑骨/动作等，有效期一年）。已核实：hy-3d-3.6 免费额度 12 月 31 日已耗尽；hy-3d-3.6-flash 本轮实测仍可调用（3 件成功）。其余 17 个（纹理、拓扑等）本轮未逐个试调用——试调用真消耗积分，且接口不返回剩余额度；剩余量无法核实，需控制台查看或后续按需验证。不得把未试的写成已可用。

## 已有但本轮未用
- 混元生 3D 直连（custom.hunyuan3d）：免费积分已用尽且自动转后付费，用户明确不开后付费，本轮未调用。
- 智谱 CogView-3-Flash：免费生图，本轮试了 1 张，带水印、质量弱于 Kolors，未采用。
- Gemini / Groq / 硅基流动文本模型：免费参谋，本轮未点名未调用。
- TripoSG、image-to-sculpt、Material Maker、PolyHaven 等本地工具：已安装未验证本轮可用性，标记未使用；TripoSG 需 GPU 显存，本机 CPU 不现实。
- Kaggle/魔搭/腾讯云算力：本轮量小未用；大批量渲染时再提前报备。
商业授权：Kolors 与 TokenHub 生成物的商用条款以平台协议为准，本轮未取得书面授权确认，正式商用前须复核（见 ASSET-SOURCE-AND-LICENSES）。
