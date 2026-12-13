# 第一关场景与节点架构（蓝图 V1.0）

状态：代码审查通过但未运行（方案层）；Creator待验证。第一关无伙伴节点，
Actors 仅主角羊；大鹅为环境生物节点。

## 节点层级建议
```
LevelRoot
├─ Environment（静态几何，Static碰撞，合批/Instancing候选）
│  ├─ Zone1_Grassland(H0) ├─ Zone2_CrateRamp(H0-H1) ├─ Zone3_SpringBridge(H1)
│  ├─ Zone4_SluiceCanyon(H0) ├─ Zone5_FloatHighland(H2)
│  ├─ Zone6_GooseTerritory(H1) └─ Zone7_BellPlaza(H2)
├─ Gameplay（机关/检查点/触发器）
│  ├─ Checkpoints×7（每区入口） ├─ Mechanisms（木桩/木箱/弹簧/木桥/
│  │  锁扣/浮木/浮台/晨钟） └─ Triggers（教学/力场/掉落检测/捷径门）
├─ Actors
│  ├─ Sheep（Dynamic胶囊+Motor） └─ Goose（环境生物，五态机）
├─ CameraRig（45°斜俯视跟随+遮挡处理+落点阴影投影）
├─ UI（左摇杆/右三键/犟气条/暂停，极简化）
└─ AudioFX（占位，事件驱动）
```

## 地形高度与碰撞组织
- 高度分级 H0/H1/H2 相对量，引擎世界坐标灰盒标定（产品规则待裁决：
  跳跃距离/高度/容错）。地面/坡道/台地 Static Box 拼接，边缘加
  不可见护栏仅用于防误落主路线（不封探索）。
- 碰撞分组：Ground/Actor/Crate/Mechanism/Trigger 分层，Trigger 只
  检测不求解；物理体数量预算见风险矩阵（待实测）。
- 主路线顺时针连通；内圈捷径连接木箱区外缘→水闸前安全高地，
  以单向落差/门控保证不跳过教学与水闸；支线（铃铛/铭牌/观景点）
  独立触发，不挂资源。

## 摄像机与高度提示
- 45°斜俯视、朝向锁定、角色屏中偏下、向移动方向超前偏移
  （Creator待验证手感）。
- 遮挡：射线检测相机-羊之间 Environment 对象，命中半透明
  （材质切换成本待实测，透明排序风险）。
- 落点阴影：羊正下方地面投影圆形阴影，高度越高越小越淡，
  落地放大（方案层，Creator待验证）；平台边缘描边/色差辅助。

## 性能风险
静态合批与GPU Instancing、ASTC纹理、阴影/透明成本、毛绒渲染、
物理体数量——全部待实测，目标值（主包≤3.2MB项目目标、DrawCall≤60、
50-60FPS）不得写成已实现。官方口径主包≤4MB/总≤30MB/独立分包≤4MB。
