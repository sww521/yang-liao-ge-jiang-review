# 04 输入→ActionManager→Motion→Bullet 依赖图（候选，非冻结）

```mermaid
flowchart TD
 T[touchId绑定 OPEN-17] --> J[摇杆连续向量] & B[跳/爆发沿触发] & H[犟住持续]
 J & B & H --> AM[ActionManager唯一状态权威 PROPOSED]
 AM --> M[Motion唯一物理输出 PROPOSED]
 M --> P[Bullet唯一物理执行 sync-step-emitEvents]
 P --> C[接触事件] --> AM
 AM --> V[视觉动画只读状态 通道唯一写者 PROPOSED]
 R[Reset/失焦/后台 OPEN-12/13/14] -.清理.-> T
 R -.清理.-> AM
 Q[犟气账本 OPEN-14] -.结算.-> AM
```

## 逐环核对
|环|已有依据|缺口|
|---|---|---|
|摇杆入统一状态|R4 E3与E4有限通过证明单指摇杆→Bullet移动成立；S3-01/05图示入ActionManager|现隔离实现未证经ActionManager仲裁四动作|
|移动/跳/爆发/犟住互斥|S3-01/05四项互斥+仲裁候选|PROPOSED未批准，状态转移表缺失|
|Motion唯一输出|S3-01/05、S3-00/03建议|接口契约、写权限清单缺失|
|Bullet唯一执行|底座R3.3 E3、R4 E3、物理边界既有|Kinematic平台时序、C01/C07保留未验证|
|多点所有权|touchId绑定PROPOSED|OPEN-17未定版，T08未验证|
|Reset/失焦/后台清理|三类推荐清输入动作速度接触账本PROPOSED；E4后台往返可操作|保留规则OPEN，T13/T14未验证|
|视觉与物理根单一写入|表现只动视觉枢轴、通道唯一写者PROPOSED；B1/B2a冻结|动画映射细表OPEN，walk/jump动画缺口|
