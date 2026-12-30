# 依赖清单
| 依赖 | 版本/来源 | SHA256 | 用途 | 性质 |
|---|---|---|---|---|
| sheep-runtime-v19.glb | v19，上一轮样板只读导入的阶段候选（TripoSG运行时导出），非正式冻结资产、未认定定稿 | 7d6853069abf114fac2552c55903e1dbb6c3ee4c509a4dc97f25d75b4ef17f18 | 主角羊+小羊羔(0.46缩放+红围巾程序化) | 阶段候选 |
| Blender | 4.2.0 本机 | - | 建模渲染导出 | 工具 |
| ffmpeg/ffprobe | 系统版 | - | 视频合成与元数据验证 | 工具 |
| NotoSansCJK | 系统字体 index=2 简体 | - | 路线图中文 | 工具 |
| Python/PIL | 系统 | - | 路线图/拼图/校验 | 工具 |
构建：`YLJ_SHEEP_GLB=<sheep-runtime-v19.glb路径> blender -b --python build_close.py -- build scene.blend`。未设置或文件缺失脚本明确报错停止，不自动换版本。无其他外部模型/贴图/字体；全部材质程序化。隔离复现限制：羊GLB不随包分发（候选资产），需按上表SHA核对自备；其余可复现。
