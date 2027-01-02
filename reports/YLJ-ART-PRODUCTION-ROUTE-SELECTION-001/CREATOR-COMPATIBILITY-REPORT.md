# Creator 3.8.6兼容性（离线判断，E3 UNVERIFIED）
实测GLB属性：flash原始与优化件均为POSITION/NORMAL/TEXCOORD_0、无扩展、OPAQUE、单材质单贴图——Creator glTF导入面最干净一档。已知坑：COLOR_1等不支持属性曾报红（已入发包检查）、meshopt压缩扩展导入失败禁用、叶卡颜色导出丢失（森林E3缺陷）、云材质颜色丢失（水体E3缺陷）。
预算建议：单件≤8000面、贴图≤1024、分区合并/实例化控DrawCall（草地图集合并258簇DrawCall3已E3实证）、主包≤4MB分包规划。比例：AI资产归一化约1单位，入库须统一尺度锚点。透明排序：植被优先OPAQUE+alphaTest，BLEND件单独评审。
本轮未备新隔离工程（无新正式资产）；E3由用户Windows实测，离线渲染不冒充E3。
