# YLJ-006 阶段B动画播放预验证 V3 交付（修正版测试包）

- 状态：**先交包等 ChatGPT 审查，审查通过后再由用户 Creator 实测，不要提前打开 Creator。** 这只是动画播放预验证包，不是 B1 正式实施包；不宣称预验证通过，不代表 B1 获批。
- 唯一工程基线：阶段A最终验收 Commit `4419d1049d4bdd14a03737cbf956e40f956d9e68`。
- 授权依据：AnimPrecheck.ts 修正版源码复审通过（源码提交 Commit `7bfc67d11b7a50abf45c47f3db9c4c6aa7b2c49d`）后，授权以原 V2 包为基础只替换该源码制作修正版预验证包。
- 开始前已阅读：仓库根 `AGENTS.md`、11 号研究纲领 `reports/design-bible-v1.1/11_爆款机制与玩家喜爱因素深度研究补充纲领.md`。11 号为研究纲领，未转为冻结参数或实施授权。本次为工程验证包整理，不包装成产品进步。
- 未调用其他 AI。

## V3 包体

- `reports/yang-liao-ge-jiang-ANIM-PRECHECK-V3.zip`，199388 字节，SHA256 `e0a4d19a4cb38b42fb5de85cc828165767d3e0e194a95506c513abaa8b488a32`，带顶层文件夹 `yang-liao-ge-jiang-ANIM-PRECHECK-V3/`，42 文件。
- 包内 `assets/scripts/AnimPrecheck.ts`：3115 字节，SHA256 `7dca7c09ed9d6bc3a2a4ce98a87ec3ce1dc70856368458852124a9306d30d382`，与复审通过源码 `reports/ylj006-anim-precheck-v2-src/assets/scripts/AnimPrecheck.ts` 逐字节一致（实算 cmp/哈希核对）。
- 包内 `SHA256SUMS.txt` 覆盖 41 文件；全新解压 `sha256sum -c` 41/41 OK，退出码 0。
- 零基础指南：包内 `ANIM-PRECHECK-GUIDE.md`，仓库副本 `reports/YLJ006-STAGE-B-ANIM-PRECHECK-V3-GUIDE.md`。

## 与 V2 包差异（逐文件实算，顶层文件夹改名 V2→V3）

仅 3 文件内容不同：
1. `assets/scripts/AnimPrecheck.ts`：3016 字节 `61534786…` → 3115 字节 `7dca7c09…`（保存 15 秒超时句柄，landing 正常结束时 clearTimeout，正常路径不再误报 LANDING-TIMEOUT；真超时仍输出）。
2. `ANIM-PRECHECK-GUIDE.md`：更新为 V3 指南（文件夹名、正常完成不应出现 LANDING-TIMEOUT）。
3. `SHA256SUMS.txt`：随上述两文件更新。

其余 39 文件逐字节相同，包括 GreyboxMain.ts、Prefab、GLB、全部 Meta、Level1RingIsland 场景、物理/移动/跳跃/相机相关内容。

## 边界

未改 Prefab/GLB/Meta/场景/物理/移动/跳跃/相机及其他无关工程内容；未重开 DIAG06/DIAG07；未修改正式工程；未新增 SheepAnimController；保留 Level1RingIsland 测试场景与原预验证流程（根节点优先查找、子节点回退、六裸名 State、idle Loop 约5秒、landing 自动单次、播完回 idle、RESULT）。整包删除即回阶段A。

## 待实测（审查通过后）

用户 Creator 3.8.6：导入 V3 包 → Level1RingIsland 编辑器预览 → 录屏点 ▶ 站着看 idle 约5秒 → 自动 landing 一次 → 回 idle 再等3秒 → 停预览发完整日志+录屏。预期关键日志：`BEGIN found=true foundAt=root-self`、STATE×6、PLAY idle/landing、LANDING-DONE、RESULT，且正常完成不应出现 LANDING-TIMEOUT。任一 FAIL 立即停止报告，不扩大修改。
