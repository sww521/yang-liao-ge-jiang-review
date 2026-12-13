# ASSET-INVENTORY-EVIDENCE-01 D1隔离原型盘点证据（D1-PROTOTYPE-09 修订）
- 本轮修订父提交（当前已推送 Review 审查仓库提交）：`f839f3adcd2e17361fa733f6e3dd1dab8bb76dfc`，不是游戏源码 Commit；本轮修订完成后的新提交须推送后生成，本文不预写其 SHA。
- 历史提交（仅历史记录）：`cc2d81a0e49b56ef78922e324d3dacae9caefe52`、`dc9c16792c17755d2c29c38db2b68a4c93e0ef41` 及更早。
- 当前阶段：D1隔离原型开发阶段；技术设计版本 D1-PROTOTYPE-07；文档修订 D1-PROTOTYPE-09。
- Node 90 PASS、0 FAIL 仅 Node 逻辑测试记录（本轮脚本内 A/B 两处分别真实重跑，完整输出见下），不代表 Creator 验收；Creator 3.8.6/Bullet/Motor/真实羊运动未验证。
- 受保护工程（正式/v1.1.4/旧沙盒）：未进入、未读取、未计算SHA。
- 盘点脚本：`reports/project-management/inventory-d1.sh`，SHA256 `0bc6cf0412033d84f7e612ad38ae824aa5687d80796631068c4a592e813a44f9`；执行命令：`bash reports/project-management/inventory-d1.sh`（工作目录 review-repo 根目录外以绝对路径执行等价，脚本内 A/B 路径写明）。
- 证据限制：原始终端输出全文保留于下节（237 行，未截断）；盘点时点之后文件若再改，SHA 以新盘点为准。

## 盘点原始完整输出（D1-PROTOTYPE-09 本轮执行，未删改）
```
inventory_time: 2026-12-13T13:12:14+00:00
node_version: v24.22.1
===== A dir: /home/hatch/workspace/yang-liao-ge-jiang-d1-prototype
--- find . -type f | sort
./BRACE-PHYSICS-DESIGN.md
./README.md
./TECHNICAL-STATUS.md
./WINDOWS-CHECKLIST.md
./creator-adapter/D1CreatorAdapter.ts
./d1-core.ts
./d1-test.mjs
./evidence/node-test-evidence.txt
--- stat + sha256sum (per file, sorted)
./BRACE-PHYSICS-DESIGN.md 13111 4d83621766da1a9f10a205ada08034fc150c305d53b90ef9e5ad38300a91d176
./README.md 4923 00f8fbbb26a27d942e92dca0aced760c71894fe6dd180a1cbbe80724bf542660
./TECHNICAL-STATUS.md 3453 90ef252dd032c6e95530ae610fdd9a6f27448f5c6cbc7dbf7ba40262d3f606c8
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15240 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /home/hatch/workspace/yang-liao-ge-jiang-d1-prototype && node d1-test.mjs)
PASS top gain 8 -> qi100
PASS same episode 0
PASS recover ends
PASS burst consumes 100
PASS J1 ledger reject
PASS after separate burst hit 0 gain
PASS first 8
PASS cooldown blocks <650
PASS second 7.5
PASS no burst in Recover
PASS brace enter
PASS no jump in Brace
PASS airborne
PASS lands to Idle
PASS sweep hit3 sorted
PASS next step deferred, dedup t1
PASS brace opposite effective
PASS brace wrong dir false
PASS fixed cap 4 + dropped
PASS reset retains qi+cooldown
PASS restart clears
PASS inject fixture-only
PASS farm first 8
PASS reset+immediate top blocked by retained cooldown
PASS after cooldown gain 7.5 not 8 (Q12 retained)
PASS reset clears vel/state/pos retains qi
PASS target A 8
PASS target B blocked same cooldown
PASS no air burst, qi kept
PASS no jump during Burst
PASS burst 99 rejected no consume
PASS brace before top
PASS top in Brace -> Recover+rearm
PASS held brace no auto re-enter after Recover
PASS release+repress re-enters Brace
PASS recover end held brace enters Brace
PASS multitouch snapshot
PASS edge consumed once
PASS cancel only brace
PASS blur clears all, no residual
PASS ledger reject reported, 3 others settle
PASS Q12 8/7.5/7
PASS Move->Idle velocity zero, pos frozen
PASS Burst end -> Recover velocity zero
PASS after Recover Idle, no residual move
PASS Brace velocity zero
PASS jump from Move keeps horiz in Airborne
PASS landing velocity zero
PASS Recover decays velocity
PASS advance edge once, burst started once qi0
PASS hit jump
PASS hit burst
PASS hit brace
PASS hit joy inside
PASS outside all = none (not joy)
PASS joy edge inclusive, beyond none
PASS first joy accepted
PASS second joy rejected
PASS rejected touch cannot steer
PASS none control rejected
PASS joy end does not clear brace
PASS duplicate brace rejected, no re-edge
PASS sweep 3 hit 2 deferred pending
PASS truncation rollback to 3rd hit
PASS next step deferred settle, t1 dedup, pending cleared
PASS sweep outside Burst no settle
PASS burst end discards deferred u4
PASS brace correct dir effective scale0.2
PASS brace wrong dir full impulse
PASS brace perpendicular full impulse
PASS brace no input full impulse
PASS brace correct dir displacement << wrong
PASS not Brace no resistance
PASS force +x resisted, force -x not
PASS step extImpulse resisted in Brace
PASS air takeoff vx0
PASS air correction works but limited (10 steps <2m/s, ground=6)
PASS air no input preserves inertia vx6
PASS air cannot instant-reverse
PASS air speed capped
PASS landing then ground Move full control
PASS burst+reset clears state/pending/vel/pos
PASS move+reset pos/vel zero
PASS acc residual half step
PASS reset clears accumulator
PASS no stale time: half+reset+half still 0 steps
PASS reset then immediate burst from origin
PASS reset retains qi/Q12/cooldown, clears externalVel
PASS reset Q12 retained gain7.5
PASS restart re-inits ledger/cooldown/qi/acc
pass=90 fail=0 (06 total)
test_exit_code[A]=0
===== B dir: /home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/d1-prototype
--- find . -type f | sort
./BRACE-PHYSICS-DESIGN.md
./README.md
./TECHNICAL-STATUS.md
./WINDOWS-CHECKLIST.md
./creator-adapter/D1CreatorAdapter.ts
./d1-core.ts
./d1-test.mjs
./evidence/node-test-evidence.txt
--- stat + sha256sum (per file, sorted)
./BRACE-PHYSICS-DESIGN.md 13111 4d83621766da1a9f10a205ada08034fc150c305d53b90ef9e5ad38300a91d176
./README.md 4923 00f8fbbb26a27d942e92dca0aced760c71894fe6dd180a1cbbe80724bf542660
./TECHNICAL-STATUS.md 3453 90ef252dd032c6e95530ae610fdd9a6f27448f5c6cbc7dbf7ba40262d3f606c8
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15240 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/d1-prototype && node d1-test.mjs)
PASS top gain 8 -> qi100
PASS same episode 0
PASS recover ends
PASS burst consumes 100
PASS J1 ledger reject
PASS after separate burst hit 0 gain
PASS first 8
PASS cooldown blocks <650
PASS second 7.5
PASS no burst in Recover
PASS brace enter
PASS no jump in Brace
PASS airborne
PASS lands to Idle
PASS sweep hit3 sorted
PASS next step deferred, dedup t1
PASS brace opposite effective
PASS brace wrong dir false
PASS fixed cap 4 + dropped
PASS reset retains qi+cooldown
PASS restart clears
PASS inject fixture-only
PASS farm first 8
PASS reset+immediate top blocked by retained cooldown
PASS after cooldown gain 7.5 not 8 (Q12 retained)
PASS reset clears vel/state/pos retains qi
PASS target A 8
PASS target B blocked same cooldown
PASS no air burst, qi kept
PASS no jump during Burst
PASS burst 99 rejected no consume
PASS brace before top
PASS top in Brace -> Recover+rearm
PASS held brace no auto re-enter after Recover
PASS release+repress re-enters Brace
PASS recover end held brace enters Brace
PASS multitouch snapshot
PASS edge consumed once
PASS cancel only brace
PASS blur clears all, no residual
PASS ledger reject reported, 3 others settle
PASS Q12 8/7.5/7
PASS Move->Idle velocity zero, pos frozen
PASS Burst end -> Recover velocity zero
PASS after Recover Idle, no residual move
PASS Brace velocity zero
PASS jump from Move keeps horiz in Airborne
PASS landing velocity zero
PASS Recover decays velocity
PASS advance edge once, burst started once qi0
PASS hit jump
PASS hit burst
PASS hit brace
PASS hit joy inside
PASS outside all = none (not joy)
PASS joy edge inclusive, beyond none
PASS first joy accepted
PASS second joy rejected
PASS rejected touch cannot steer
PASS none control rejected
PASS joy end does not clear brace
PASS duplicate brace rejected, no re-edge
PASS sweep 3 hit 2 deferred pending
PASS truncation rollback to 3rd hit
PASS next step deferred settle, t1 dedup, pending cleared
PASS sweep outside Burst no settle
PASS burst end discards deferred u4
PASS brace correct dir effective scale0.2
PASS brace wrong dir full impulse
PASS brace perpendicular full impulse
PASS brace no input full impulse
PASS brace correct dir displacement << wrong
PASS not Brace no resistance
PASS force +x resisted, force -x not
PASS step extImpulse resisted in Brace
PASS air takeoff vx0
PASS air correction works but limited (10 steps <2m/s, ground=6)
PASS air no input preserves inertia vx6
PASS air cannot instant-reverse
PASS air speed capped
PASS landing then ground Move full control
PASS burst+reset clears state/pending/vel/pos
PASS move+reset pos/vel zero
PASS acc residual half step
PASS reset clears accumulator
PASS no stale time: half+reset+half still 0 steps
PASS reset then immediate burst from origin
PASS reset retains qi/Q12/cooldown, clears externalVel
PASS reset Q12 retained gain7.5
PASS restart re-inits ledger/cooldown/qi/acc
pass=90 fail=0 (06 total)
test_exit_code[B]=0
===== sha256 per-file comparison A vs B
file_list: IDENTICAL
MATCH ./BRACE-PHYSICS-DESIGN.md 4d83621766da1a9f10a205ada08034fc150c305d53b90ef9e5ad38300a91d176
MATCH ./README.md 00f8fbbb26a27d942e92dca0aced760c71894fe6dd180a1cbbe80724bf542660
MATCH ./TECHNICAL-STATUS.md 90ef252dd032c6e95530ae610fdd9a6f27448f5c6cbc7dbf7ba40262d3f606c8
MATCH ./WINDOWS-CHECKLIST.md dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
MATCH ./creator-adapter/D1CreatorAdapter.ts d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
MATCH ./d1-core.ts f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
MATCH ./d1-test.mjs 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
MATCH ./evidence/node-test-evidence.txt 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
comparison_result: ALL_MATCH
```

## 一致性结论
- A 原始工作目录与 B Review 同步副本分别独立盘点、分别计算 SHA256，逐文件比对结果见上 `comparison_result: ALL_MATCH`；未以副本 SHA 冒充工作目录 SHA。
