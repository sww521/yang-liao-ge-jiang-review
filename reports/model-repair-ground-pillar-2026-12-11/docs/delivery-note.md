# 交付说明：模型修复第一项候选

本目录为独立隔离交付，等待 ChatGPT 审核。未经进一步授权，不替换资产、不组装 Creator 工程、不提交 Git、不发布 Release。

## 候选资产

- `assets/ground-v4-candidate-v2.glb` / `.blend`
- `assets/stone-pillar-n1-candidate-v2.glb` / `.blend`
- `assets/textures/`：候选贴图源文件；GLB 已内嵌图片，无外部图片引用。

## 对照与渲染图

- `renders/ground-before-after-close.png`：地面近景前后对照，左原右候选。
- `renders/pillar-before-after-close.png`：石柱近景前后对照，左原右候选。
- `renders/ground-original-game-row.png` / `renders/ground-candidate-game-row.png`：1280×720、约 42°、FOV 50 游戏镜头三连排，同相机同灯光，用于看接缝与游戏距离观感。
- `renders/pillar-before-after-game.png`：游戏镜头石柱前后对照，左原右候选。
- `renders/candidate-context-game.png`：候选地面三连排 + 候选石柱同框游戏镜头。
- `renders/ground-candidate-close.png` / `renders/pillar-candidate-close.png`：候选近景 Blender 渲染。

## 文档

- `docs/model-repair-difference-note.md`：缺陷盘点、造型修复、尺寸兼容、几何/材质/面数/文件大小、Draw Call 与包体估算、冲突与待裁决。
- `docs/file-inventory.md`：正式交付文件大小与 SHA-256。
- `docs/original-inventory.txt`：原件对象、包围盒、面数、材质盘点。
- `docs/candidate-reimport-check.txt`：候选 GLB 回导入包围盒、面数、材质核对。
- `scripts/`：贴图生成、候选构建、交付渲染、清单生成脚本。

## 停点

交付后停止，等待 ChatGPT 审核。地面家族其他尺寸是否批量生成、照片异常根因、面数/性能取舍均在差异说明中列为待裁决，未自行扩大范围或降低目标。
