# 生产链复现说明
1. Kolors 生图：提示词见 PROMPT-AND-GENERATION-LOG，1024x1024，steps20，guidance7.5；概念图裁底部 6% 避水印。
2. TokenHub hy-3d-3.6-flash 图生 3D：generate_type Normal，face_count 200000，并发上限 3；原始 GLB 哈希见 SHA256SUMS（分片还原后核对）。
3. Blender 4.2.0 运行 blender-project/compose.py：减面、归一化、地形/道路/群落/远景组装、五机位渲染、导出 GLB。脚本含全部参数与随机种子 11。
4. gltf-transform dedup + resize 512：场景 GLB 55,881,260→8,328,464 字节。
5. Creator 工程 creator-project/ai-composition-sample，3.8.6，1280x720 预置。
分片还原见 evidence/RESTORE.md。
