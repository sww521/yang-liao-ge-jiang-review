# ASSET-INVENTORY-EVIDENCE-01 D1隔离原型盘点证据（D1-PROTOTYPE-08）
- 盘点时间：2026-12-13T21:08:59+08:00 (Asia/Shanghai)
- 基准提交：`cc2d81a0e49b56ef78922e324d3dacae9caefe52`（Review审查仓库提交，不是游戏源码Commit）
- 当前阶段：D1隔离原型开发阶段；技术设计版本 D1-PROTOTYPE-07
- Node版本：v24.22.1
- 受保护工程（正式/v1.1.4/旧沙盒）：未进入、未读取、未计算SHA。
- Creator 3.8.6/Bullet/Motor/真实羊运动：未验证。Node结果仅逻辑测试。

## A. Muse原始工作目录
- 实际盘点路径：`/home/hatch/workspace/yang-liao-ge-jiang-d1-prototype`
- 目录树：
```
BRACE-PHYSICS-DESIGN.md
README.md
TECHNICAL-STATUS.md
WINDOWS-CHECKLIST.md
creator-adapter/D1CreatorAdapter.ts
d1-core.ts
d1-test.mjs
evidence/node-test-evidence.txt
```
|相对路径|大小(字节)|SHA256|
|---|---|---|
|BRACE-PHYSICS-DESIGN.md|12909|0861c24f080748e21c4124ce4e7a3569584f08fc8e0abd25c0e155743ff534b5|
|README.md|4673|1825e883f31088aa9d6504f3f533e1584d628380ef6d75f435776387650fe64b|
|TECHNICAL-STATUS.md|3168|4f1d16d1dc06f6705ec767eded32a7967044cc78009efca1ca7adc5da7e073b1|
|WINDOWS-CHECKLIST.md|2299|dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1|
|creator-adapter/D1CreatorAdapter.ts|9892|d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac|
|d1-core.ts|15895|f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010|
|d1-test.mjs|15240|4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d|
|evidence/node-test-evidence.txt|3059|1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200|

- 测试命令（cwd=`/home/hatch/workspace/yang-liao-ge-jiang-d1-prototype`）：`node d1-test.mjs`
- 退出码：0
- 原始输出末行：`pass=90 fail=0 (06 total)`

## B. Review仓库同步副本
- 实际盘点路径：`/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/d1-prototype`
- 目录树：
```
BRACE-PHYSICS-DESIGN.md
README.md
TECHNICAL-STATUS.md
WINDOWS-CHECKLIST.md
creator-adapter/D1CreatorAdapter.ts
d1-core.ts
d1-test.mjs
evidence/node-test-evidence.txt
```
|相对路径|大小(字节)|SHA256|
|---|---|---|
|BRACE-PHYSICS-DESIGN.md|12909|0861c24f080748e21c4124ce4e7a3569584f08fc8e0abd25c0e155743ff534b5|
|README.md|4673|1825e883f31088aa9d6504f3f533e1584d628380ef6d75f435776387650fe64b|
|TECHNICAL-STATUS.md|3168|4f1d16d1dc06f6705ec767eded32a7967044cc78009efca1ca7adc5da7e073b1|
|WINDOWS-CHECKLIST.md|2299|dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1|
|creator-adapter/D1CreatorAdapter.ts|9892|d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac|
|d1-core.ts|15895|f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010|
|d1-test.mjs|15240|4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d|
|evidence/node-test-evidence.txt|3059|1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200|

- 测试命令（cwd=`/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/d1-prototype`）：`node d1-test.mjs`
- 退出码：0
- 原始输出末行：`pass=90 fail=0 (06 total)`

## 一致性
- 工作目录与Review副本逐文件SHA256一致：是（分别独立计算，未以副本SHA冒充工作目录SHA）。
