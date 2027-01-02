# 实时 vs 烘焙 vs Blender 精修
基线 HEAD：28d8d094a96bbb85926938d2ebbddb2c8c49972a（任务书基线；施工时远程 HEAD 已前进至 f6ba65e8565c67debb0837cdf7b447d8bfd40caf，本轮只新增独立目录，不覆盖并发提交）。
工具版本：@casmo/tree.js 1.1.0（npm）、three 0.187、Node v24.22.1、Blender 4.2.0（Linux 无头，Cycles CPU）。
证据等级：E0 文档 / E1 离线生成 / E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator）。
边界：未改正式工程/正式场景/主角羊/路线机关相机玩法；未购买、未付费。
## 四阶段
1. tree.js 实时（编辑器 WebGPU 预览）：painterly 包裹光+冠渐变+spray 贴图，明亮圆润，手绘感成立。
2. 导出 GLB（Node exportBakedPlant）：**贴图丢失**（images=0，材质无 baseColorTexture）。原因：Node 无 DOM，纹理不加载（包内 textures 类型说明明示 Outside a browser texture is created without an image）。结果叶卡成暗色碎三角片，images/sheet-seven-styles.png painterly 即此状态。官方 Guide 亦明示 Painterly 烘焙是近似：标准 glTF 带不了包裹光与随光移动的冠渐变，靠 COLOR_0 烘渐变+_PAINT/_MASS_NORMAL 自定义属性重建。
3. Blender 导入原始 GLB：**失败**。_PAINT vec4 与其它属性维度不一致，Blender 4.2 glTF 导入 ValueError（logs/blender-render.log 首轮）。剥离自定义属性后可导入（glb/stripped/）。
4. Blender 精修后：补回包内 spray/bark 贴图（提亮版 grass/bright-spray-*.png）、顶点色提亮、alpha clip、缩放定高、原点贴地，导出 oak-final/spruce-final。画面接近实时方向但仍暗于实时、冠团分离与裸枝仍在（images/oak-final-*.png）。
## 差异解释
实时好看的一半来自运行时着色（包裹光、渐变、spray alpha）；烘焙只剩几何+顶点色。Cocos 标准材质同样带不了包裹光，除非自定义 Effect 重建（见风动报告的 painted 重建说明）。不得用编辑器预览图冒充烘焙资产品质。
