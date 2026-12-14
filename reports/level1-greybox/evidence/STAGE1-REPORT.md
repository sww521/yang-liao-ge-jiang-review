# YLJ-006 第一阶段补交与修正报告（待 Creator 实测）

基准 Commit 5c5c51fc。本轮为第一阶段补交与技术修正，非第二阶段。
验证等级：全部为 E1 静态审查；无 E2 Node 测试（本工程无 Node 测试套件）；
无 E3 Creator 运行证据（云端无 Creator 3.8.6，未编造截图/日志）。

## 1. 正式主场景（已实际创建）
- `assets/scenes/Level1RingIsland.scene`：以用户 Creator 导出的空场景
  （test-empty）为结构模板生成，含 SceneAsset/Scene/SceneGlobals、
  Main Light（DirectionalLight）、Main Camera（Camera）、
  GreyboxRoot（挂 GreyboxMain 脚本组件，脚本 UUID 与
  GreyboxMain.ts.meta 一致，meta imported=false 强制编辑器导入编译），
  子节点 Ground/Step1/Step2/Platform/CrateA/CrateB/Pillar/Sheep，
  位置与缩放（=尺寸）写在场景文件里。
- GreyboxMain 运行时接管（adopt）这些场景节点并挂
  MeshRenderer/BoxCollider/RigidBody，布局以场景文件为准，
  不是脚本另造一套世界冒充场景；节点缺失时才按同表 fallback 创建
  （仅供临时 Test-* 场景），并打 SCENE fallback-create 日志可辨。
- 诚实风险：场景文件未经 Creator 实际打开验证；脚本组件引用靠
  UUID 压缩规则生成，若编辑器导入报错须回传截图再修，不得宣称已打开通过。
- 临时测试场景与主场景分开：命名 Test-*，本工程当前无临时场景。

## 2. 主角控制与物理修正
- grounded：改为胶囊中心向下 raycastClosest（mask=GROUND|PROP，
  距离=半高+半径+0.18），且命中法线 y>0.6 才算支撑；
  墙壁接触无法满足，不再把贴墙当站立。射线 API 不可用时
  grounded=false 并打 BLOCKED 日志，不回退到接触计数冒充。
- 跳跃：仅 grounded 时触发；空格边沿触发（按住不连跳），
  非接地按跳打 JUMP rejected 日志。
- 状态切换 idle/move/jump-up/fall 与 LAND 日志保留；
  落地挤压、移动起伏、待机呼吸为程序化占位反馈。
- 分组/掩码与对象一致：Ground/Step/Platform=GROUND(1) mask SHEEP|PROP；
  Crate/Pillar=PROP(4) mask SHEEP|GROUND（此前误全为 GROUND）；
  Sheep=SHEEP(2) mask GROUND|PROP。逐个打 GM 日志回读。
- 移动稳定性：水平速度由输入直接设定、无输入即停；垂直速度保留
  物理值并钳制最大下落 -18 m/s；角速度每帧清零防翻滚；
  allowSleep=false 防小速度休眠。移动 4.0 m/s、跳跃 vy=5.6 为候选值未冻结。
- 相机：接管场景 Main Camera，启动即吸附跟随位（无开场飞掠），
  帧率无关指数平滑 + lookAt 主角。
- 转向：视觉头在 -Z，yaw=atan2(-dir.x,-dir.z) 使 -Z 对齐移动方向，
  平滑插值取最短角。
- 触屏：改用 view.getVisibleSize().width 判左右半屏（此前硬编码 1280
  设计宽，实际分辨率不同会错位）；快速轻点（<250ms 且移动<24px）跳跃，
  松开转向按压不再误跳。正式虚拟摇杆/按钮未做。

## 3. 动画诊断
工程内无正式羊模型、无骨骼、无 AnimationClip、无 SkeletalAnimation
资源，无法创建/播放 State，未伪造动画通过。盒体占位+程序化反馈
不等于骨骼动画。正式毛绒模型与待机/移动/跳跃/落地动画待资源到位后
在隔离工程导入诊断，与移动系统分离。本轮未从旧工程复制冻结资源。

## 4. 已完成 / 未完成 / 风险
- 已完成（E1）：独立工程目录与 ZIP、正式主场景文件、修正后源码、
  目录树与 SHA256 清单（见工程根 SHA256SUMS.txt）。
- 未完成：Creator 3.8.6 打开/预览、移动跳跃落地贴墙不跳、相机跟随
  均未实测（E3 待用户 Windows 按指南跑一次回传截图+日志）；
  正式羊模型动画缺失；虚拟摇杆未做。
- 风险：场景文件与脚本组件引用未经编辑器验证（见第 1 节）；
  raycastClosest 签名按 3.8 文档写法，未实测，日志 GROUND mode 可判。
- 边界：未修改 YLJ-001/002/003、C11/C12；未合入正式工程；
  未扩展水闸/大鹅/浮台/晨钟/救援/回程；未冻结任何数值。
