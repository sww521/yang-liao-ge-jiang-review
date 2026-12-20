# 报告84 C′ E3最后7轮有效补测修复（停等用户亲测）

任务：YLJ-CPRIME-E3-FIX-002-R1。唯一基线：报告83 HEAD `00943881fb41f4d2b04a5cdb6471d690fd9c6cfb`。
目标：修G键冲突、M7平台驱动、日志导出，补齐7轮有效物理测试申请M10闭合复审。
本报告为修复+补测包准备，未启动Creator、未伪造7轮结果；不宣称M10通过、C′胜B或E3整体通过。
原113有效轮保留不重跑；原污染轮永久保留标记无效（报告83）；M6c B r1离群、M5逆向爆发、M7-cont轨迹差异保留不删。

## 1. G键冲突修复
根因：CPrimeE3Main与旧FixtureMain双监听G（补测 vs L1-M7003-RETEST-G），B/X亦双监听。
修复：①FixtureMain删除G旧绑定（按G只打禁用日志）；②CPrimeE3Main静态e3Active，E3运行期FixtureMain忽略全部按键；③CPrime单次锁startedOnce，重复G忽略，单次按键只启动一次队列；④D/F本包禁用，G只跑7轮。E3-BEGIN记录keyCheck。

## 2. M7平台驱动修复
根因：预登记恒速1m/s kinematic，但驱动只在轮始setPosition+setLinearVelocity一次，逐歩从不驱动；Bullet kinematic仅速度不移动（旧夹具driveAt逐歩位置+速度+sync才动）。
修复：逐歩setPosition(x=step/60,y=0.2,z=0)→syncSceneToPhysics→setLinearVelocity(1,0,0)，位置与速度一致交Bullet求解；不改角色位置、不伪造平台速度、不改预登记参数（恒速1m/s、360步、charPos[0,1.2,0]不变）。
证据字段：RUN-BEGIN platDriveCheck；STEP platPos/platVel/platOffset/platProfileVel/supportGap/supportOverlap/pos/velReal/grounded；RUN-END platTravel/validPlatform（travel>0.5为脚手架有效性门，非预登记PASS阈值）/charEnd。step60平台位移<0.1立即E3-BLOCKED中止队列，不继续无效轮。
注：平台3×3、360步行程约6m，角色滑移/掉落与否为实测采集，support字段如实记录；grounded=y<1.0近似不作平台有效性判定。

## 3. 日志导出修复
弃用localStorage全量分片（必超限）。改Blob文件下载：文件=原始日志payload（LF连接）+末行`EXPORT-SHA256 kind=sha256 hash=<SHA256(payload UTF-8)> payloadBytes=`；同进程blob.text()读回记EXPORT-BLOB-READBACK sameProcess=true（只证明Blob内容一致）。无SubtleCrypto时降级标注fnv1a32-NOT-sha256，不冒充。下载API不可用记EXPORT-FAILED。
真实持久化/独立读回：须用户回传下载文件E3-auto-final7.txt后，独立重算payload SHA256并与控制台日志逐字节比对；未回传前UNVERIFIED，控制台全量日志仍主证据。

## 4. 补测队列（仅7轮）
M6b-brace-imp-fwd C′ r3 ×1；M7-platform B×3、C′×3。队列计数本机模拟核对7轮顺序无误。换轮清线/角速度+clearForces+wakeUp。
包：133909字节，SHA256 `ceb1374701b5c2ed7058f56c2d9f125c4989a2c62045152215b38a2d654f5326`，61条目，包内已核e3Active/platTravel/EXPORT-BLOB。ZIP待父代理浏览器上传覆盖`reports/yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip`并取回核对后才是最终HEAD。
指南：`84-实测指南-E3最后7轮.md`。预览STANDBY→只按一次G→等E3-DONE auto（勿X，E3-BLOCKED则停）→回传下载文件+控制台另存txt（RUN-END应7）。

## 5. 本机验证（E1静态，非E3）
静态断言全过：CPrime无sys.localStorage、旧G绑定已删、e3Active守卫、单次锁、7轮过滤、逐歩平台驱动、Blob导出、无start生命周期命名。驱动未经Creator编译验证，平台真实承载/下载可用性UNVERIFIED，以亲测日志为准。
未改C′/B算法、物理参数、预登记阈值、A/B/B1/B2a/L1Core、正式工程；未扩大矩阵，未启动E4/E5。

## Gemini
带完整背景实际调用，gemini-3.8-flash未降级。采纳：sync后赋速顺序、换轮clearForces、SHA256只算payload且UTF-8/LF、grounded不卡平台有效性、6m行程滑移风险记录。未采纳：wx文件系统/Base64分段导出（本轮Creator编辑器预览，Blob+控制台双渠道足够）；input.targetOff强拔监听（e3Active守卫+删G绑定已根除，且强拔可能误伤E3自身监听）。

玩家可玩内容无新增。停等用户亲测7轮回传，分析后交ChatGPT复审裁决M10。
