# 提示词与生成记录

生图：硅基流动 Kwai-Kolors/Kolors，1024x1024，steps 20，guidance 7.5，2027-01-02 16:45-16:46。
1. 树："single stylized cartoon oak tree for a cute 3D mobile game, lush rounded green canopy with natural volume and layered leaves, short warm brown trunk, soft hand-painted texture, bright spring colors, whole tree centered on plain white background, no ground, no shadow, game asset concept art, high quality"
2. 岩石："single stylized cartoon rock formation for a cute 3D mobile game, warm grey layered stone with soft rounded edges and a little green moss on top, hand-painted texture, bright daylight, whole rock centered on plain white background, no ground, game asset concept art"
3. 灌木："single stylized cartoon flowering bush for a cute 3D mobile game, lush rounded green leaves with small pink and yellow flowers, hand-painted texture, bright spring colors, whole bush centered on plain white background, no ground, game asset concept art"
4. 草地纹理："seamless hand-painted grass ground texture for a cute 3D mobile game, bright spring green with soft color variation and tiny clover leaves, top-down flat texture, no objects, no shadows, tileable game texture"
图生 3D：TokenHub hy-3d-3.6-flash，generate_type Normal，face_count 200000，输入为概念图裁切底部 6%（避水印）。
- 树任务 1530858809123217408，completed，耗 25 积分，产出 GLB/OBJ/MTL/ZIP。
- 岩石任务 1530858825896050688，completed，耗 25 积分。
- 灌木任务 1530858840660189184，completed，耗 25 积分。
Blender 4.2.0：Decimate 减面、归一化（居中、底面归零、高度归一）、场景组装、Cycles 32 采样 1280x720 双机位渲染。脚本本地留存 blender_pipeline.py，可复现。
