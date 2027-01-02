# 树叶灰白根因
证据：原 GLB 解析，oak leaves 贴图 bright-spray-lobed 平均 RGB (203,203,203)，spruce bright-spray-needle (200,200,200)，均为灰度喷图；材质无 baseColorFactor，alphaMode BLEND，网格带 COLOR_0/COLOR_1 顶点色。Blender 材质靠顶点色混出绿色，Creator 标准材质默认不启用顶点色，故灰白。森林中少数绿色树为 LOD3 Impostor 烘焙图（颜色已烘入），解释同场绿/灰并存。
修复（scripts/fix_leaf_glb.py）：按亮度色板把颜色烘入贴图本身（橡树暗->春绿->黄绿透光，冷杉深绿系），alphaMode MASK cutoff 0.45 防透明排序与白边，doubleSided。非运行时染色。修复后解析：橡树叶 (134,191,82)、冷杉叶 (84,154,94)，LOD0/1/2 一致，切换无色跳。LOD3 原烘焙绿色保留。
残余：树冠团块/裸枝为源资产结构问题，本轮不无限重做，如实登记。
