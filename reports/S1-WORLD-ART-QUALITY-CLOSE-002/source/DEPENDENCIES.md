# DEPENDENCIES — YLJ-S1-WORLD-ART-QUALITY-CLOSE-002

| 依赖 | 版本/标识 | 来源 | SHA256 | 用途 | 许可 |
|---|---|---|---|---|---|
| Blender | 4.2.0 (hash a51f293548ad) | blender.org 官方 Linux 包，本机 `~/workspace/tools/blender/` | 见构建日志 | 场景构建、Cycles 渲染、GLB 导出 | GPL |
| 主角羊阶段候选 GLB | sheep-runtime-v19.glb，4,567,820 字节 | 本项目 TripoSG 候选线（上一轮登记资产，未静默替换） | `7d6853069abf114fac2552c55903e1dbb6c3ee4c509a4dc97f25d75b4ef17f18` | 主视觉/救援/回程镜头中的主角羊（真实尺度 1.15m） | 项目自有候选，未进正式工程 |
| ffmpeg/ffprobe | 本机系统版 | 系统包 | — | 视频合成与元数据/全解码验证 | LGPL/GPL |
| Python + Pillow | 系统 Python 3 / Pillow 10.2.0 | 系统包 | — | 对照板合成、manifest/校验脚本 | PSF / HPND |

- 无付费插件、无付费素材、无外部贴图/模型采购；草、树、水、岩石、远景、云均为本轮自研程序化资产（`source/build_art.py`）。
- 未使用 Megascans、Sand3D、混元生3D 生成物（按用户此前决定留作备用/主角线，本轮不中途换工具）。
- 构建脚本通过环境变量 `YLJ_SHEEP_GLB` 读取羊候选；未设置或文件不存在时明确报错退出，不静默替换其他版本（故障注入已验证，见 logs/）。
- 复现命令（在交付目录外、任意路径）：
  `YLJ_SHEEP_GLB=<sheep-runtime-v19.glb 路径> blender -b --python source/build_art.py -- build scene.blend`
  `YLJ_SHEEP_GLB=... blender -b scene.blend --python source/build_art.py -- stills final images main,overview,...`
  `python3 source/verify_art.py <交付目录>`
