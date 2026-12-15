# YLJ006-LOCALSTORAGE-PROBE-01 存储探针

任务：最小化验证 Creator 3.8.6 PreviewInEditor 跨预览轮次存储——
第一轮写入的测试数据，停止预览后，第二轮能否读到。
本轮只验证存储能力，不接入 emitRunEnd，不改变 RUN-BEGIN/runId/RUN-END。

## 基线与 B-A 完整性（实施前核对，E1）

- GreyboxMain.ts 修改前 SHA256 `5088d007ce1fd7c84c76bb2fc9495275d6bdf032ec8cae5040664183181ab2d7`；
  ZIP 修改前 25551 字节，SHA256 `416a247bf8a3719846192f6aaf03ac08c6ba628dd8856c4bc0ec1ee99c59b703`，
  与 Review 副本 cmp IDENTICAL。
- B-A 完整保留：`angularFactor = new Vec3(0, 0, 0)`（原 L186）、
  BUILD 含 `rotation=visualOnly` 与 `platform=solidPedestal top=1.5 bottom=0.0`、
  emitRunEnd/onDisable/onDestroy 与 input.off 六条解绑均在。

## 实现（仅 GreyboxMain.ts 诊断段）

- 接口：Cocos Creator 3.8.6 官方 `sys.localStorage`（自 `cc` 导入 `sys`），
  未假定浏览器 `localStorage` 在 PreviewInEditor 可用；其实际可用性正是本探针要验证的。
- 独立键 `YLJ006_STORAGE_PROBE`，不占用/覆盖任何游戏现有数据（本工程此前无存储使用）。
- `onLoad` 中 RUN-BEGIN 之后、buildWorld 之前调用 `storageProbe()`：
  先 `getItem` 读上一轮记录，再 `setItem` 写本轮唯一测试编号（probeId = 本轮 runId）。
- 日志（均含 probeId 与原始值 raw）：
  - `[STORAGE-PROBE] READ_SUCCESS probeId=<本轮> key=YLJ006_STORAGE_PROBE raw=<上一轮值>`
  - `[STORAGE-PROBE] READ_EMPTY probeId=<本轮> key=... raw=<null/空>`
  - `[STORAGE-PROBE] READ_FAILED probeId=<本轮> key=... raw=null error=<异常>`
  - `[STORAGE-PROBE] WRITE_SUCCESS probeId=<本轮> key=... raw=<本轮 probeId>`
  - `[STORAGE-PROBE] WRITE_FAILED probeId=<本轮> key=... raw=<本轮 probeId> error=<异常>`
- 读、写各自 try/catch 隔离：存储异常只打日志，不抛出，
  不影响游戏逻辑、输入解绑与生命周期。
- 未改：B-A 物理参数、羊模型/尺寸、碰撞体、场景、Prefab、移动/跳跃、
  squash/bob、RUN-BEGIN/runId 生成、emitRunEnd/RUN-END 逻辑。
  未触碰 YLJ-001/002/003、C11、C12、D1；未迁移正式工程。

## Creator 3.8.6 两轮测试步骤（用户 Windows 执行）

1. 删旧解压文件夹，解压本 ZIP，Creator 打开工程，双击 Level1RingIsland 场景。
2. 第一轮：清 Console，点 ▶ 预览。应见 `[STORAGE-PROBE] READ_EMPTY`（首次）
   或 READ_SUCCESS（raw 为更早轮次编号），随后 `WRITE_SUCCESS probeId=<第一轮编号>`。
   记下第一轮 probeId。点 ■ 停止预览，复制 Console 日志存 txt（第 1 轮）。
3. 第二轮：不清工程数据，清 Console，再点 ▶ 预览。看 READ 行：
   - `READ_SUCCESS ... raw=<第一轮 probeId>` = 跨轮读到，存储跨预览轮次可用；
   - `READ_EMPTY` = 未读到上一轮（存储未持久化或被清）；
   - `READ_FAILED`/`WRITE_FAILED` = 接口异常，附 error 原文。
   点 ■ 停止，复制日志存 txt（第 2 轮），两轮一起回传。
4. 顺带确认羊移动/跳跃/朝向正常（B-A 无退化）；有红字原样截图，不改代码。

## 证据边界

- 能证明：若第二轮 READ_SUCCESS 且 raw 恰为第一轮 probeId，
  则 `sys.localStorage` 在本机 Creator 3.8.6 PreviewInEditor 环境中
  跨预览轮次可写可读（E3，用户实测后成立；当前 UNVERIFIED）。
- 不能证明：RUN-END 回调是否执行（本探针未接入 emitRunEnd）；
  不能证明微信真机/正式构建的存储行为；READ_EMPTY/FAILED 不能直接
  证明回调未执行（还须排除存储不可用、写入失败、环境清理等）。
- 当前等级：E1 静态自查；E2 无；E3 探针版未实测 UNVERIFIED。
  完成后停止，等待 ChatGPT 静态审查，不自行推进 RUN-END 方案 B。
