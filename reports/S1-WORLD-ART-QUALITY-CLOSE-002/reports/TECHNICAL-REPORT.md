# TECHNICAL-REPORT — YLJ-S1-WORLD-ART-QUALITY-CLOSE-002

## 环境与复现
- Blender 4.2.0（hash a51f293548ad），Cycles，AgX-Punchy，曝光 0.32，唯一太阳主光。
- 构建：`YLJ_SHEEP_GLB=<sheep-runtime-v19.glb> blender -b --python source/build_art.py -- build scene.blend`；缺失该环境变量时脚本明确报错退出（故障注入日志 logs/fault_missing_sheep.log），不静默替换羊版本。
- 静帧：1280×720、20 samples、adaptive threshold 0.06、OpenImageDenoise；28 个固定机位 + 3 张对照板（Pillow 合成，图内仅 ASCII 标签）。
- 视频：1280×720、24fps 逐帧真实渲染（world 72 帧 / vegetation 48 / falls 56 / rescue 56，合计 232 帧），8 samples、threshold 0.09，ffmpeg libx264 合成；ffprobe 原始输出与全解码结果见 logs/ffprobe_*.json 与 logs/verify.log。无改元数据、无重复帧冒充。
- 渲染路线说明：用户 2026-12-30 批准 Kaggle GPU 渲染并上传场景脚本与羊 v19；Kaggle 账号 GPU 会话上限 2 已满（其他线占用），羊模型拆分上传完成 2/3、第三份与渲染任务排队等待（watcher 自动重试）。为不耽误交付，本轮静帧与视频先以本机 CPU 完成；Kaggle 任务若后续跑通，产物只作同机位高采样对照，不替换本轮证据口径。Eevee 软件 GL 在本机实测不可用（缺 libEGL、surfaceless 断言失败、xvfb 软件渲染超时），故用 Cycles。

## 场景统计（build_final.log STATS_JSON 原始输出）
- 对象 649（mesh 603、curve 9）、静态三角面 234,192、GN 实现面 734,029、材质 55。
- GN 分项（polys）：草与灌木、苔藓、花、树、岩石、芦苇、宽叶，详见 logs/build_final.log。
- 对比上一轮：对象 537→649、静态三角面 175,019→234,192；GN 实现面为视觉样板密度，未做运行时预算裁剪（如实申报）。

## GLB 优化前后（真实导出数据）
| 文件 | 字节 | 内容 |
|---|---|---|
| source/scene.glb | 12,064,384 | 结构导出（含远地/云，排除隐藏散布源与 mask） |
| source/scene_optimized.glb | 11,297,116 | 优化版（再排除 GN 散布宿主、远地、云） |
- 差值 767,268 字节（约 6.4%）。GLB 为结构子集，完整场景（含 GN 散布）以 source/scene.blend（32,030,339 字节）为准；不声称 GLB 可直接进正式工程或微信包体达标。

## 校验与故障注入
- `python3 source/verify_art.py <交付目录>`：20 项图片、4 段视频（h264/1280×720/24fps/帧数/全解码）、六报告、源文件、manifest 逐文件 SHA256+字节复算；原始输出 logs/verify.log，退出码见日志尾。
- 故障注入：删除任一图片/改坏 manifest 哈希/缺失羊依赖，校验与构建均变红（logs/fault_*.log），证明门禁拒绝不完整交付。
- manifest.json 含全部交付文件 path/bytes/sha256，提交后以 GitHub API 取回核对。

## 证据等级
E0 视觉设计、E1 静态资产源工程、E2 自动化验证复现。Creator/微信/真机/玩家 UNVERIFIED，不跨级。
