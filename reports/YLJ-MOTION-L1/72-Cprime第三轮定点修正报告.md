# 报告72：C′第三轮定点修正与E2准入前闭合（YLJ-CPRIME-REPAIR-003）

基线：报告71最终 `96936998e47f97399247dc450743248f25ad5d93`（含进度同步）。架构依据：`reports/YLJ-MOTION-ARCH-REVIEW-002/01-Cprime运动架构审查报告.md` §24.3/§24.6/§27.1–§27.4/§28.1。源码 `reports/YLJ-CPRIME-IMPLEMENT-001/src/MotionCPrime.ts`（sealWithEvidence:81、replaceGuard、sampleSource:69/sampleGuard:73、validateLedger），测试 `reports/YLJ-CPRIME-IMPLEMENT-001/tests/test-cprime.mjs`。Gemini带完整背景实际调用（3.8不可用降级3.6-flash）：采纳不用假Store冒充封存、采样与注销同原子段紧邻；未采纳“旧链先终结再新register”（与四事件链旧fade-end回引新clear/fade-create冲突）、未采纳取消独立采样事件（架构要求采样严格早于注销）。

## 四项修正（旧行为→新行为）
1. **封存不自证**：旧=调用者传`ledgerComplete:true`+`mem://`引用+内存序列化即`fail-sealed`。新=`ledgerComplete`由模块`validateLedger`自算忽略调用者声明；六项证据（log/ledgerSnapshot/parameterSnapshot/failRecord/runEpochEventRef/integrityRefs）逐项与真实账本/配置/FAIL记录/eventSeq水位交叉核验，记录evidenceId/type/runId/ref/payloadMatches/refIsPersistent/checksumOk/saved/readbackVerified/unverifiedReason；纯逻辑无真实持久化，**一律`fail-seal-incomplete`**，`persistenceVerified=false`，incomplete禁新run且外部授权也不能放行，原FAIL不可覆盖。真实持久化未验证、未伪造。
2. **Guard替换真实旧淡出项**：旧=旧Guard活动态无淡出项却写旧`guard-fade-end`。新=`replaceGuard`先真实clear旧Guard生成唯一旧淡出项，再新register→新clear→新fade-create→旧fade-end(superseded)终结该真实项，旧项回填actualEndStep/finalWeight/fadeEndEventSeq/terminalReason及双向supersedes关联；validateLedger查每条guard/source fade-end对应真实唯一淡出项（owner/run/epoch/seq/planned一致）、淡出项必有clear/fade-create事件且已结束、superseded旧项必真实存在。
3. **注销前采样严格早于注销**：旧=采样eventSeq与注销同号。新=`sampleSource/sampleGuard`先独立emit采样事件占seq，紧接着注销事件占下一seq（同步原子段，采样seq=注销seq-1）；零权重/TTL/Guard激活同口径。validateLedger逐项查采样seq严格小于注销、为注销前最新before-clear采样、run/epoch/configVersion/owner/physicsStep/weight一致、采样事件真实存在、终态后无采样/贡献。
4. **94场景映射**：见下表。原65项保留（其中3项封存断言随架构语义修正更新并注明：r70-seal-complete/r70-seal-can-new-run/r71-F02/r71-F17实际4处期望由fail-sealed改为fail-seal-incomplete，不删测试不降其余断言）；报告71新增38项保留；本轮新增71项r72-*。**总计174/174 PASS**。

## 94场景映射（场景→测试→入口→结果）
入口说明：G/S正例经setGuard/replaceGuard/clearGuard/registerSource/cancelSource/step真实入口；G/S/L负例经真实validateLedger主入口；F经sealWithEvidence/tryExternalWrite/authorizeNewRun/canStartNewRun真实封存入口。全部PASS，F02/F17为真实持久化未实现下的incomplete结果（不冒充sealed）。

|组|映射|
|---|---|
|G01–G07|r72-G01-register、r72-G02-activate、r72-G03-clear-fade、r72-G04-fade-planned-end、r71-G05-replace-chain-valid、r72-G06-register-early-ok、r72-G07-sequential-guards|
|G08–G14|r71-G08-no-new-clear、r71-G09-no-new-fade-create、r71-G10-no-old-fade-end、r71-G11-backref-clear、r71-G12-backref-fade、r71-G13-supersedes-wrong、r71-G14-supersedes-fade-ghost|
|G15–G20|r71-G15-register-late、r72-G16-register-step-late、r71-G17-cover-step、r71-G18-cross-run、r71-G19-cross-epoch、r71-G20-seq-dup|
|G21–G24|r72-G21-contrib-after-terminal、r71-G22-fade-end-dup、r72-G23-weight-after-end、r72-G24-planned-contradiction（另r72-G-old-fade-item-real/old-item-deleted/wrong-owner/wrong-run/wrong-epoch/dup、r72-G-sample-before-clear/sample-seq-equal）|
|S01–S08|r72-S01-register、r72-S02-refresh、r72-S03-sample-before-cancel、r71-S04-fade-item-valid、r72-S05-fade-end-planned、r72-S06-zero-weight-valid、r72-S07-config-run-isolation、r72-S08-multi-fade-match|
|S09–S16|r71-S09-config-missing、r71-S10-config-run、r72-S11-sample-cfg-wrong、r71-S12-sample-missing、r71-S13-sample-wrong-owner、r72-S14-sample-step-wrong、r71-S15-fade-item-dup、r72-S16-extra-fade-item|
|S17–S24|r71-S17-fade-item-missing、r72-S18-fade-not-ended、r71-S19-fade-item-wrong-owner、r71-S20-planned-wrong、r71-S21-final-weight、r72-S22-contrib-after-end、r72-S23-sample-after-terminal、r72-S24-expected-count-tamper（另r72-S-sample-seq-equal/late/epoch-wrong）|
|L01–L06|r71-L01-no-source-events、r72-L02-no-guard-events、r71-L03-no-fade-config、r71-L04-no-samples、r71-L05-no-fade-items、r71-L06-no-guard-fade-items|
|L07–L14|r72-L07-run-mismatch、r72-L08-cfg-mismatch、r72-L09-epoch-mismatch、r72-L10-seq-dup、r72-L11-seq-gap、r72-L12-event-reorder、r72-L13-cancel-before-register、r72-L14-fade-end-before-create|
|L15–L20|r72-L15-replace-chain-missing-one、r72-L16-replace-backref-wrong、r71-L17-sample-mismatch、r72-L18-fade-item-mismatch、r71-L19-expected-tamper、r72-L20-contrib-terminated|
|L21–L26|r72-L21-contrib-after-terminal、r72-L22-summary-missing-field、r72-L23-summary-type、r71-L24-summary-mismatch、r72-L25-summary-claims-complete、r72-L26-incomplete-not-true|
|F01–F05|r72-F01-pending-to-incomplete、r71-F02-six-evidence（incomplete）、r72-F03-readback-unverified、r71-F04-ledger-incomplete-not-sealed、r71-F05-no-target-incomplete|
|F06–F10|r72-F06-no-writer、r72-F07-no-source-evidence、r72-F08-no-guard-evidence、r72-F09-no-eventseq、r72-F10-cfg-mismatch|
|F11–F15|r72-F11-save-fail-incomplete、r72-F12-readback-fail-incomplete、r72-F13-checksum-wrong、r72-F14-snapshot-tamper、r72-F15-incomplete-no-new-run|
|F16–F20|r72-F16-no-auth、r71-F17-auth-new-run（incomplete仍禁）、r72-F18-no-overwrite、r72-F19-sealed-flag-not-success、r72-F20-no-reset-clear（另r72-F-mem-ref-reject、r72-F-forged-ledgerComplete）|

## 测试与回归
- C′纯逻辑：**174/174 PASS**（原65+报告71新增38+本轮新增71），原始输出`reports/YLJ-CPRIME-IMPLEMENT-001/raw/72-test-raw.txt`，完整Diff`reports/YLJ-CPRIME-IMPLEMENT-001/raw/72-diff.txt`。
- 回归：test-l1 510/510、test-fixture 78/78、static-check 58/58、test-guard-isolation 14/14，exit均0（同原始输出）。
- 性能：100源×1000步约192ms（Node v24.22.1纯逻辑，非Creator/Bullet/微信真机）。
- 测试包38717字节，SHA256 `d15ce00b6f272d39d6dbeb5d5c8afcc2e672b7984bbda0a7c509d7b2d6bbf7d6`（本地hidden_files/cprime72-2026-12-20/，ZIP待父代理上传入仓核对后才是最终HEAD）。

## 未完成/未验证
真实持久化与独立读回未实现（封存正确停留在fail-seal-incomplete，fail-sealed路径待真实存储接入后验证）；BEN-1~4收益待办保留；Creator/Bullet/微信真机未验证；玩家可玩内容无新增。

本轮仅完成C′独立模块定点修正与纯逻辑测试，未接入运动夹具，未修改A/B，未启动Creator，未实施C′单独E2，未进行A/B/C′正式比较，未证明C′胜过B。真实持久化及Creator验证状态按实际证据如实标注。现已停止工作，等待ChatGPT复审。
