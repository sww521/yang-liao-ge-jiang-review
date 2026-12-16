# GLB动画轨道只读分析
对象 fluffy-sheep-v2.glb 415784字节 SHA256 96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d（只读解析JSON+BIN accessor，未改资源）
层级：FluffySheep(39)>SheepArmature(38)>Root(8)>Body(3)>Head(2)>Ear_L/R，四腿Leg_FL/FR/BL/BR挂Root；mesh节点9-37挂FluffySheep。六动画 idle/charge/sprint/landing/respawn_sheepish/intro。
|动画|Root translation|Root rotation/scale|其他translation|
|---|---|---|---|
|idle|2关键帧恒(0,0,0)范围0|恒等/(1,1,1)|Body(0,0.52,0)等全部恒定|
|landing|2关键帧恒(0,0,0)范围0|恒等/(1,1,1)|全部恒定，Head/Ear微差<6e-8m浮点噪声|
Body scale idle 1→1.01/1.035呼吸，landing 0.74-1.12挤压，均为骨骼内部变形非根位移。
区分：物理根=Sheep刚体（唯一运动），实例标定节点fluffy-sheep-runtime（scale1/y-0.65/yaw180不变），骨骼内部Root恒零。结论无Root Motion漂移，无需改GLB/Prefab；E3验站立不漂移脚底贴地。
声明：未改工程代码/场景/Prefab/GLB/Meta/物理。
