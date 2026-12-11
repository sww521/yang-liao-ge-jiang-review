# 公开 UUID 泄露盘点与公开夹具处理方案（修订版）

> 日期：2026-12-11（修订：补全泄露盘点与 A 方案动作清单）
> 本文件只报告与建议。**本轮未删除任何远端文件、未修改或重写
> Git 历史、未强制推送**；清理动作等 ChatGPT 审核与用户批准后执行。
> 本文件全部 UUID 打码呈现。

## 一、完整泄露盘点

盘点方法：对审查仓库当前公开 HEAD 的全部文件做全文检索
（本地 HEAD 副本 369 个文件，是全部文本文件的推送源；
经浏览器上传的均为 PNG 图片，不含 UUID 文本），
检索完整主 UUID 与 24 个完整子 UUID；
每文件历史提交经 GitHub API 按路径查询。
远端代码搜索返回 incomplete/0 结果，索引不可靠，未作为依据。

结果：**6 个文件**含完整实际 UUID，全部仍在当前 HEAD：

| 文件路径 | 完整主 UUID 出现次数 | 完整子 UUID 出现次数（唯一数） | 当前在 HEAD | 历史提交（新→旧） |
|---|---|---|---|---|
| `reports/ground-v4-trial-failure-investigation-supplement-2026-12-11.md` | 2 | 0 | 是 | `586ac587`、`435bade2` |
| `reports/ground-v4-prefab-subasset-verification-2026-12-11.md` | 5 | 3（1 个，即 gltf-scene 子项） | 是 | `18758aac`、`d71339c0`、`ac667a71` |
| `reports/ground-v4-prefab-subasset-fix-plan-2026-12-11/acceptance-checklist.md` | 2 | 1（1 个） | 是 | `dbab9d44` |
| `reports/ground-v4-prefab-subasset-fix-plan-2026-12-11/format-gate-verification.md` | 2 | 1（1 个） | 是 | `8eef700a` |
| `reports/ground-v4-prefab-subasset-fix-plan-2026-12-11/mock-test-plan.md` | 1 | 0 | 是 | `8eef700a`、`dbab9d44` |
| `reports/ground-v4-prefab-subasset-fix-plan-2026-12-11/ground-v4.glb.meta.fixture.json` | 52 | 51（24 个，全部子资源） | 是 | `8eef700a` |

说明：

- ChatGPT 已确认的三处（夹具 52、format-gate-verification 2、
  mock-test-plan 1）与盘点一致；另发现三处此前未列：
  补充调查报告 2 次、核验报告 5 次、验收清单 2 次。
- 子 UUID 完整形式只出现在夹具（24 个全量）与三份报告中
  引用的 gltf-scene 子项（1 个唯一值）。
- 本仓库至今无删除提交；历史暴露 = 上表各文件的历次版本，
  自提交 `435bade2` 起，至当前 HEAD `a12c6843` 持续存在。
- 责任说明：夹具推送前助理曾声明“不回复按公开实际值处理”，
  用户未回复后按默认公开，ChatGPT 裁定超出约定范围；
  其余五份报告中的完整 UUID 为此前各轮报告的既有写法，
  同属本次清理范围。今后公开材料一律只保留统计数据、
  校验结果和打码 UUID，完整夹具只留本地。

## 二、当前 HEAD 暴露 vs 历史提交可访问（必须区分）

- **当前 HEAD 暴露**：上表 6 文件在 HEAD 可直接访问，
  未登录即可读取。这是 A 方案能处理的部分。
- **历史提交仍可访问**：即使 A 方案删除/打码 HEAD 文件，
  历史提交 `435bade2`、`ac667a71`、`d71339c0`、`18758aac`、
  `586ac587`、`dbab9d44`、`8eef700a` 中的文件版本
  仍可通过提交链接公开访问，完整 UUID 仍在其中。
  **A 方案不能声称彻底清除历史暴露。**
- A 方案效果的准确表述：**降低当前 HEAD 的持续暴露，
  保留历史审计链。** 彻底清除历史只能走 B 方案
  （重写历史 + 强制推送），代价见下。

敏感性评估不变：UUID 是资产标识符而非凭据，不授予访问权；
主要风险是资产指纹关联与超出约定范围本身，严重程度低；
是否已被第三方抓取未知，按“可能已被收录”评估。

## 三、处理选项（不变）

| 选项 | 效果 | 风险/代价 |
|---|---|---|
| A. 只删 HEAD 夹具 + 报告打码 | 降低当前 HEAD 的持续暴露，保留历史审计链 | 历史提交仍可公开访问完整 UUID |
| B. 连同历史清除（重写 + 强推） | 仓库内彻底移除（已抓取副本除外） | 全部后续提交 SHA 改变、审核链接与同步记录失效、需强推协调 |
| C. 仓库转私密 | 未登录不可读 | ChatGPT 连接器未安装，匿名审核链中断 |
| D. 保持现状 | 零操作 | 超范围暴露持续，与约定不符 |

推荐仍为 **A**（与低敏感性相称、不破坏审计链）；
B 仅当用户或 ChatGPT 判定历史暴露不可接受时单独批准执行。

## 四、A 方案最终动作清单（等批准后执行，本轮不执行）

删除（1 个文件）：

1. `reports/ground-v4-prefab-subasset-fix-plan-2026-12-11/ground-v4.glb.meta.fixture.json`
   —— 新提交从 HEAD 删除；完整夹具只保存在本地目标工作区。

打码（5 个文件，完整实际 UUID 改打码形式，统计与结论不变）：

2. `reports/ground-v4-trial-failure-investigation-supplement-2026-12-11.md`（2 处）
3. `reports/ground-v4-prefab-subasset-verification-2026-12-11.md`（5 处）
4. `reports/ground-v4-prefab-subasset-fix-plan-2026-12-11/acceptance-checklist.md`（2 处）
5. `reports/ground-v4-prefab-subasset-fix-plan-2026-12-11/format-gate-verification.md`（2 处）
6. `reports/ground-v4-prefab-subasset-fix-plan-2026-12-11/mock-test-plan.md`（1 处）

配套动作：

7. 测试脚本 `format-gate-test.js` 改为引用本地夹具路径并注明
   夹具不入公开仓库（脚本本身不含完整 UUID，无需打码）。
8. 推送后 API 核对：HEAD 无夹具文件、5 份打码文件 Blob SHA
   与本地一致、全仓复检完整 UUID 出现次数为 0；
   同步记录追加，历史提交不改。
9. 交付报告中明确写明：历史提交仍可公开访问完整 UUID，
   本次清理只降低当前 HEAD 的持续暴露、保留历史审计链。

## 五、待批准事项

- A 方案动作清单（上节 1–9）是否执行，由 ChatGPT 审核、
  用户批准；批准前维持现状，不删除、不打码、不重写、不强推。
- 代码实施（v0.1.3）与本清理相互独立，均未获授权，
  不因清理批准而自动进入实施。
