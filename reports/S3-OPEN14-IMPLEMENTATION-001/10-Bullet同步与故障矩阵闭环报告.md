# OPEN-14 Bullet同步与故障矩阵闭环报告（E1/E2，待独立复审）

基线：736bfefd5734a22541d9062137248b7aad85aaaf
回滚备份 tar SHA256：dad85dc91ac927d82f0c65b03ff716e841e001d828e86738825857f82811095f
监督技能：evidence_code_review、proof_of_work、defect-fixing-verification-loop（先读后做）。

## 修复
- BulletPhysicsPort.restoreState：Node位置恢复后强制 PhysicsSystem.syncSceneToPhysics() 场景→Bullet同步；同步API缺失/抛错失败关闭（bullet-sync-unavailable），不得用Node读回冒充Bullet恢复；线/角速度写Bullet刚体并读回核验。E2静态断言S1限定restoreState段内同步调用存在。
- MotionCore：恢复后独立核验 snapshotState 与事务前快照一致（位置/线速度/角速度），表面成功但状态不符 rollbackOk=false；快照失败（null/抛异常）无写入无结算。
- 故障矩阵互不重复 F1快照null/F2快照抛/F3副作用后抛/F4副作用后失败事件/F5写后读失败/F6速度不符/F7恢复抛/F8恢复表面成功状态不符/F9 Bullet同步失败双状态替身（Node与Bullet独立，同步失败不伪报）。
- 恢复失败断言 rollbackOk=false+physicsFault锁存+safeStop+后续拒绝，不要求物理状态伪造相等。

## 证据
- 基线红 22/26（FAIL F1/F2/F8/S1）→ 绿 26/26（09号）。
- 全量 182 PASS、0 FAIL（原179保留+3新增）。
- 八类变异全检出（含跳过Bullet同步MUT7、恢复核验绕过MUT8），恢复全绿，哈希在09号。
- 包 74532 字节 SHA256 714605dc5b327e649985c8db58e842955f9a0c3fef69b14928b436123fae2d46，仓库仅.b64入仓。
- 本轮为E2替身+静态证据，非Creator/Bullet E3实测；真实Bullet同步效果待E3（须用户另行批准）。

## 边界
DynamicCube未分类、有效抵抗外力未接入、冲量速度未校准、E3/E4/E5未验证、正式工程未改、topHit:null门禁关闭。
修改：BulletPhysicsPort/MotionCore、rectification测试、02/09/10证据、包.b64、CURRENT-STATUS。
