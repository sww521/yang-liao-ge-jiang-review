# Creator Effect 与渲染后端兼容性
基线 HEAD daf638855e6f45f9fa83e4cc3e0fc2e7830de269（施工前远程核对为当前 HEAD）；隔离目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；正式工程/正式资源/冻结羊/玩法水位物理零修改。证据等级：Blender 离线渲染 E2、Creator 工程静态/类型检查 E2、Creator E3 待用户 Windows 实测 UNVERIFIED、微信 E4/E5 UNVERIFIED。执行者不自宣通过，用户审美裁决、ChatGPT 独立复审。
## 自研 Effect
creator-project/water-visual-prototype/assets/resources/caustics-effect.effect：按 Cocos 官方 Effect 语法（CCEffect YAML + CCProgram GLSL），顶点用内置 general-vs:vert，片元自研双层焦散采样；透明混合、depthWrite false、cull none。无 WebGPU、无计算着色器、无全屏后处理，目标为 Creator 3.8.6 标准渲染管线（WebGL2/微信小游戏同管线）。
## 回退
脚本加载 Effect 失败时自动回退 builtin-unlit 透明材质并写日志，不黑屏不崩溃；回退时焦散静态不滚动。
## 未验证
本机无 Linux 版 Creator，Effect 编译与运行结果 UNVERIFIED，须用户 Windows Creator 3.8.6 实测（打开场景点运行，按键 5 看焦散滚动、B 下载日志）。桌面效果不等于微信真机效果，E4 UNVERIFIED。不同渲染后端差异待 E3/E4 分别记录。
## 脚本检查
WaterPrototype.ts 经 TypeScript 5.6 类型检查（cc 桩）exit 0；这只证明语法/类型层，不证明 Creator 编译通过。
