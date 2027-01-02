# YLJ-WATER-VISUAL-PROTOTYPE-001 任务结果
基线 HEAD daf638855e6f45f9fa83e4cc3e0fc2e7830de269（施工前远程核对一致）；唯一目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；正式工程/正式资源/冻结羊/玩法水位物理零修改。证据：Blender 离线渲染 E2、Creator 工程静态与 TypeScript 类型检查 E2、Creator E3 待用户 Windows 实测 UNVERIFIED、微信 E4/E5 UNVERIFIED。执行者不自宣通过，用户审美裁决、ChatGPT 独立复审。即使样板通过也不自动集成正式场景，正式集成另行授权。

## 结论（建议，待裁决）
- 焦散：双层低强度（alpha 0.15/0.11）池面可读、改善浅水层次，建议保留方向；高强度单层呈规则白纹，舍弃。海面下焦散偏弱，正式采用需深度衰减遮罩。
- 湿润水线：方向成立、成本最低，建议优先；当前样板湿润带偏淡、岸线几何偏直，正式采用须与水位同一数据源绑定。
- 羊入水：涟漪+梯形尾迹成立；水花面片近景纸片感，建议降档（更小更透或序列帧）。对象池硬上限涟漪12/水花48/尾迹8，代码层防堆积，长时运行待 E3 实测。
- Creator 运行：隔离工程已备（预置场景/相机/光照/Profiler，打开只点运行），本机无 Linux 版 Creator，E3 UNVERIFIED；微信 E4 UNVERIFIED。不以 Blender 图冒充 Creator 结果，不以编辑器帧率推断真机。

## 五问回答
1. 焦散改善层次？池面是（双层低强度）；海面弱、深水需衰减。
2. 湿润消除硬切？部分：接触带柔化，但岸线直几何仍可读。
3. 入水反馈自然准确？涟漪接触点/尾迹方向准确；水花纸片感残余。
4. Creator 3.8.6 正确运行？未验证（E3 待用户 Windows）。
5. 成本值得？组合估算 DrawCall 55<80（节点计数口径）、三角增量 3824、贴图增量约110KB（256版），值得进 E3 验证；真机结论无。

## 样板与证据
- A 瀑布：renders/A_front|A_side|A_oblique|A_close|A_caustics_none|single|double|A_wet_off|on.jpg，videos/A-waterfall.mp4。三股3D体积（Solidify 0.30m），非单层贴片。
- B 海面岸边：renders/B_front|oblique|close|baseline|caustics_only|wet_only|combo.jpg，videos/B-sea-shore.mp4。顶点色深浅渐变单平面。
- C 羊入水：renders/C_oblique|close|contact|expand|trail|fade.jpg，videos/C-sheep-entry.mp4。冻结 V10 羊只读导入，哈希 9c5ee0ca4b0ad48058c9789e18d02a21e6661cd9e2c218404a4c7e8558147e13 前后一致。
- Creator 工程：creator-project/water-visual-prototype.zip（顶层文件夹，解压后 Creator 打开该文件夹）。
- 自制贴图 textures/ 9 张；源文件 source/water-prototype.blend|.glb；脚本 scripts/；性能原始记录 evidence/。
- Gemini 参谋：evidence/gemini/（任务书原文发送、原始意见、处理对照）。结论必须先改，已用一轮针对性整改（湿润提亮收窄、尾迹梯形、涟漪平滑重做、瀑布纹理打断）。

## 用户 E3 操作（大白话）
1. 解压 water-visual-prototype.zip，Creator 3.8.6 打开解压出的 water-visual-prototype 文件夹。
2. 双击 assets/scenes/WaterPrototype.scene，点上方运行按钮（▶）。
3. 按键：1瀑布 2海面 3羊入水；4无效果 5仅焦散 6仅湿润 7仅入水 8三项组合；R重放入水，N切换低速/高速/斜向/静止再入水，B下载日志。
4. 看：焦散是否自然、岸边是否硬切、涟漪是否从羊脚扩散、水花是否遮羊；左上 Profiler 看 FPS 与 DrawCall。测完把 B 下载的日志发回。

## 未验证项
Creator E3 运行与 Effect 编译、微信开发者工具/真机 E4、玩家 E5、真实 FPS/内存/加载/构建包体、长时连续触发堆积、不同渲染后端差异。落水判定/游泳/水位/物理未触碰，仍 OPEN。

## 检察官十条核对表
1. 逐文件逐行查：build_scene.py/render_shots.py/render_video.py/export_creator_glb.py/assemble_creator.py/WaterPrototype.ts/caustics.effect 逐段查；发现 C 岛盖池、面片立方体、涟漪三层黑环、跳过补丁签名不符，均已修并重渲。
2. 证据来源：渲染图/视频 E2（Blender Cycles 本机）；TS 类型检查 E2（tsc exit0）；性能为 GLB 节点计数估算并标口径；E3/E4/E5 UNVERIFIED 不跨级。
3. 失败分支追问：Effect 加载失败→脚本回退 builtin-unlit 透明材质并记日志，焦散静态；资源加载失败→日志记录不假成功。
4. 失败不被覆盖：渲染中断/重启如实记录，续渲跳过已有图；门禁失败退出码非零独立保留（evidence/gate.log）。
5. 失败向上传播：对象池超限拒绝新增不崩溃；模式切换清池；无正式工程传播面（隔离目录）。
6. 异常二次抛错：脚本日志拼接不读不可信异常 message 插值外传；门禁脚本异常即非零退出。
7. 测试替身层级：Blender 渲染只证明离线视觉，不证明 Creator/真机；tsc stub 只证明语法类型层，不证明 Creator 编译。
8. 参数裁决依据：DrawCall<80 为任务书内部观察目标非冻结标准；帧率/内存阈值 OPEN 未升级；效果强度为样板候选值待裁决。
9. 状态生命周期：FX 开关由按键模式设置、节点 active 切换、入水池 spawn/expire/destroy 闭环、日志 B 导出；无跨层正式状态。
10. 生产测试共用实现：样板与正式工程零共用修改；冻结羊只读复制哈希核对；测试事件仅隔离工程。
机器门禁脚本退出码：见 evidence/gate.log（scripts/gate.py）。
