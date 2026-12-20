# 报告86 C′ E3 M7承载耦合与日志证据链集中修复（停等用户亲测6轮）

任务 `YLJ-CPRIME-E3-FIX-003-R1`，唯一基线报告85 HEAD `9422270e6123a3b7bf513eccb33c664c32538720`。只修隔离E3夹具（平台耦合/validPlatform门/SHA导出），只跑 M7-platform B/C′各3共6轮，原114有效轮保留不重跑。不改 MotionCPrime/B 算法、报告79预登记参数、A/B/B1/B2a/L1Core/正式工程；不人工补角色位移/速度；不宣称C′胜B、M10通过或E3整体通过。玩家可玩内容无新增。

## 根因（证据支持）

报告85：平台0→5.983m真实移动，角色x≈0未随行，B/C′一致。代码核查：

1. **控制器世界系零速刹车（主因）**：M7-platform input=[0,0]。MotionB.stepForce 原生有 supportVel 参数（R4支撑相对速度，target=supportVel+input×targetSpeed），但E3驱动调用未传、默认0；MotionCPrime 无输入时 target=0、err=target−velReal，E3喂世界系速度。两者都以世界系零速为目标主动输出反向力，抵消平台摩擦带速。L1夹具此前M7承载成立正是传了 supportVel。
2. **grounded近似失效**：grounded=char.y<1.0，平台上y≈1.149恒false，B走空中加速度上限、状态机不进地面态。
3. **平台驱动顺序与L1不一致**：报告84为 setPosition→sync→setLinearVelocity；L1已验证顺序为 setLinearVelocity→setPosition→syncSceneToPhysics。sync覆写transform可能清隐含接触速度。
4. 物理配置本身无误：平台 RigidBody KINEMATIC 先于 BoxCollider(3×0.4×3)、group4/mask7、allowSleep=false；角色 Capsule(r0.35/cyl0.6) mass5、friction0.5/restitution0.1、mask GROUND|PROP、allowSleep=false。摩擦组合约0.25（平台默认0.5×角色0.5），滑移量本轮逐步记录，不改摩擦参数。

Gemini带完整背景实际调用（gemini-3.8-flash未降级）：同意根因与修复方向；指出C′喂相对速度须显式声明输入契约、滑移量必须入日志、grounded为第一死穴。采纳三项。未采纳：无。

**C′输入契约声明**：本轮验证的是“C′在支撑物参考系下的控制收敛性”——夹具层喂 velReal−supportVel（支撑局部系速度），MotionCPrime.ts 零改动。若正式接入时C′直接接世界系速度，承载结论不自动成立，须另行裁决，不在本轮包装。

## 修复Diff（仅夹具）

- `CPrimeE3Main.ts`：队列只剩 M7-platform 6轮；B传 supportVel=平台实际速度（supported时）；C′喂支撑局部系 velReal；grounded=原近似 OR supported（重叠且|supportGap|<0.1）OR 真实接触事件；平台驱动改L1顺序（赋速→setPosition→sync）；接触事件 enter/stay/exit 跟踪 Platform 并记录接触法线；STEP新增 supported/supportVel/contactPlat/contactNormal/relPos/relVel/charTravel/charSleeping/platSleeping；RUN-BEGIN新增 physConfig 运行时读回（B/C′同条件证据）；RUN-END 用新门。
- `PlatformGate.ts`（新增）：validPlatform 须同时满足平台travel>0.5（既有判据不变）、角色同向随行 charTravel>0、真实接触步>0、末端仍重叠、接触持续到末段；逐项 reasons 输出；slip=platTravel−charTravel 只记录。**不新增数值PASS线**，滑移阈值如需冻结列PROPOSED待批。
- `Sha256.ts`（新增）：crypto.subtle 优先，纯JS SHA-256（FIPS 180-4）兜底，永不降级FNV冒充。导出：payload UTF-8/LF 计算真实SHA256，尾行 `EXPORT-SHA256 algo=sha256 impl=… hash=… payloadBytes=…`；Blob读回从实际Blob字节独立重算，尾行 `EXPORT-BLOB-READBACK sameProcess=true ok=…`，不一致记 EXPORT-FAILED 不下载。自动下载 `E3-m7-final6.txt` 保留（用户规矩：以后所有测试包标配自动下载，不手动另存控制台）。
- 证据区分：Blob同进程读回≠真实持久化独立读回；后者须用户回传下载文件后独立重算，未回传前 UNVERIFIED。

## 自动化验证（E2，本机Node）

`test86 PASS`：SHA256空串/abc已知向量、中文UTF-8、LF、10000字节与node:crypto一致；篡改/截断哈希必变（拒绝负例）；validPlatform正例（真实随行）通过，负例三例拒绝（平台动角色不动=报告85情形、短暂重叠后滑走、无接触证据）。未启动Creator，未伪造6轮结果。

## 测试包与亲测

包 `yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip` 138019字节，SHA256 `e190d3219c0b7d963cf8525c131a760209acf1a59f432be0b90c4ff8bc9bee07`，65条目，包内已核 supportVel/EXPORT-BLOB-READBACK/evaluatePlatform。ZIP段待浏览器上传覆盖 `reports/yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip` 并取回核对后才是最终HEAD，不要提前转交审查。

亲测：解压新文件夹→Creator打开→MotionFixture场景→编辑器预览（STANDBY不自动跑）→只按一次G跑6轮→等E3-DONE勿按X→自动下载 E3-m7-final6.txt 原样回传（RUN-END应6条）。

## 未验证与保留

- 6轮承载是否真实成立：UNVERIFIED，等用户亲测日志；平台动角色仍不随行则立即停止报告，不凑数。
- 真实持久化独立读回：UNVERIFIED，等下载文件回传独立重算。
- M5逆向爆发异常、M6犟住C′不利、M6c B r1离群、M7-cont轨迹差异：全部保留，不因本轮关闭。
- 有效114/120、M10未闭合；6轮有效后也只申请ChatGPT复审M10闭合，不自行宣布。
