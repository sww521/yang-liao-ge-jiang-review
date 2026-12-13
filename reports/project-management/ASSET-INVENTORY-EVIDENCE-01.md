# ASSET-INVENTORY-EVIDENCE-01 D1隔离原型盘点证据（D1-PROTOTYPE-11 修订）
- 本轮修订父提交（D1-PROTOTYPE-10 修订完成提交，已推送 Review 审查仓库提交）：`f2b0be06812ef8f16bd6234011e01b3f85da0e45`，不是游戏源码 Commit；本轮（11）修订完成提交须推送后生成，本文不预写其 SHA。
- 历史提交（仅历史记录）：`05079e6cb959c5fc7100dc33ff9f3e619059b4b3`（10 轮父提交）、`f839f3adcd2e17361fa733f6e3dd1dab8bb76dfc`、`cc2d81a0e49b56ef78922e324d3dacae9caefe52`、`dc9c16792c17755d2c29c38db2b68a4c93e0ef41` 及更早。
- 当前阶段：D1隔离原型开发阶段；技术设计版本 D1-PROTOTYPE-07；文档修订 D1-PROTOTYPE-11。
- Node 90 PASS、0 FAIL 仅 Node 逻辑测试记录（本轮脚本内 A/B 两处分别真实重跑，完整输出见下），不代表 Creator 验收；Creator 3.8.6/Bullet/Motor/真实羊运动未验证。
- 受保护工程（正式/v1.1.4/旧沙盒）：未进入、未读取、未计算SHA。
- 盘点脚本：`reports/project-management/inventory-d1.sh`，SHA256 `85896b2da111b1e8b6ad76074b7368078bff4238ad61e621a5d4bf03052a2733`；执行命令：`bash reports/project-management/inventory-d1.sh`（工作目录 review-repo 根目录外以绝对路径执行等价，脚本内 A/B 路径写明）。
- 证据限制：原始终端输出全文保留于下节（237 行，未截断）；盘点时点之后文件若再改，SHA 以新盘点为准。

## 历史记录：盘点原始完整输出（D1-PROTOTYPE-09 当时执行，未删改）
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

## 盘点原始完整输出（D1-PROTOTYPE-10 本轮执行，未删改）
执行命令：`bash reports/project-management/inventory-d1.sh`；脚本 SHA256 `85896b2da111b1e8b6ad76074b7368078bff4238ad61e621a5d4bf03052a2733`；最终退出码 0。
```
inventory_time: 2026-12-13T13:19:01+00:00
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
./BRACE-PHYSICS-DESIGN.md 15099 aec61c35ac7c4c77a017ee672d50d5db7c6b5047a0dca3861bb4260af640a01e
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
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
./BRACE-PHYSICS-DESIGN.md 15099 aec61c35ac7c4c77a017ee672d50d5db7c6b5047a0dca3861bb4260af640a01e
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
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
MATCH ./BRACE-PHYSICS-DESIGN.md aec61c35ac7c4c77a017ee672d50d5db7c6b5047a0dca3861bb4260af640a01e
MATCH ./README.md c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
MATCH ./TECHNICAL-STATUS.md c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
MATCH ./WINDOWS-CHECKLIST.md dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
MATCH ./creator-adapter/D1CreatorAdapter.ts d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
MATCH ./d1-core.ts f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
MATCH ./d1-test.mjs 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
MATCH ./evidence/node-test-evidence.txt 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
comparison_result: ALL_MATCH
===== final summary
test_exit_code[A]=0
test_exit_code[B]=0
file_list_mismatch=0
sha_mismatch=0
final_result: PASS
final_exit_code=0
```

## 失败路径验证（D1-PROTOTYPE-10，临时隔离副本，未破坏正式盘点目录）
方法：复制原型到 /tmp/inv-fail-a 与 /tmp/inv-fail-b（两处内容相同、SHA 将一致），在两处 d1-test.mjs 首行注入 `process.exit(1);`，以 `INVENTORY_A=/tmp/inv-fail-a INVENTORY_B=/tmp/inv-fail-b bash reports/project-management/inventory-d1.sh` 执行；验证后临时副本已删除。
结果：comparison_result ALL_MATCH，但 A/B 测试退出码均为 1，脚本最终退出码 1——证明测试失败不被 SHA 一致掩盖。完整原始输出：
```
inventory_time: 2026-12-13T13:19:07+00:00
node_version: v24.22.1
===== A dir: /tmp/inv-fail-a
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
./BRACE-PHYSICS-DESIGN.md 15099 aec61c35ac7c4c77a017ee672d50d5db7c6b5047a0dca3861bb4260af640a01e
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15257 9c931bddfffc84f8b514754a11255fbd7dbd9157252e4a9f44bf1ac57982425d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/inv-fail-a && node d1-test.mjs)
test_exit_code[A]=1
===== B dir: /tmp/inv-fail-b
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
./BRACE-PHYSICS-DESIGN.md 15099 aec61c35ac7c4c77a017ee672d50d5db7c6b5047a0dca3861bb4260af640a01e
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15257 9c931bddfffc84f8b514754a11255fbd7dbd9157252e4a9f44bf1ac57982425d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/inv-fail-b && node d1-test.mjs)
test_exit_code[B]=1
===== sha256 per-file comparison A vs B
file_list: IDENTICAL
MATCH ./BRACE-PHYSICS-DESIGN.md aec61c35ac7c4c77a017ee672d50d5db7c6b5047a0dca3861bb4260af640a01e
MATCH ./README.md c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
MATCH ./TECHNICAL-STATUS.md c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
MATCH ./WINDOWS-CHECKLIST.md dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
MATCH ./creator-adapter/D1CreatorAdapter.ts d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
MATCH ./d1-core.ts f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
MATCH ./d1-test.mjs 9c931bddfffc84f8b514754a11255fbd7dbd9157252e4a9f44bf1ac57982425d
MATCH ./evidence/node-test-evidence.txt 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
comparison_result: ALL_MATCH
===== final summary
test_exit_code[A]=1
test_exit_code[B]=1
file_list_mismatch=0
sha_mismatch=0
FAIL_REASON: A node test failed (exit 1)
FAIL_REASON: B node test failed (exit 1)
final_result: FAIL
final_exit_code=1
```

## D1-PROTOTYPE-11 盘点脚本五种场景独立验证（临时隔离副本，完整输出，未删改）
- 脚本 `reports/project-management/inventory-d1.sh` SHA256 `85896b2da111b1e8b6ad76074b7368078bff4238ad61e621a5d4bf03052a2733`（本轮未改脚本逻辑，10 轮退出码修复后原样）；每种场景独立复制临时副本执行、互不代替，执行后临时副本已删除，真实工作目录与 Review 副本未被破坏。
- 场景1仅A失败/场景2仅B失败的隔离方法：两副本 d1-test.mjs 首行注入同一行、仅当 cwd 以指定后缀结尾时 exit 1，故文件列表与 SHA 保持一致，失败原因单一。
- 结果汇总：场景1退出码1（FAIL_REASON: A node test failed）、场景2退出码1（B node test failed）、场景3退出码1（file list mismatch）、场景4退出码1（sha256 mismatch）、场景5退出码0（final_result: PASS）。

### 场景 1：仅 A Node 测试失败（两副本注入同一行、仅 cwd 以 -A 结尾时退出1，文件列表与SHA保持一致）
命令: INVENTORY_A=/tmp/d1-11-case1-A INVENTORY_B=/tmp/d1-11-case1-X bash /home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/project-management/inventory-d1.sh
```
inventory_time: 2026-12-13T13:22:39+00:00
node_version: v24.22.1
===== A dir: /tmp/d1-11-case1-A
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
./BRACE-PHYSICS-DESIGN.md 15485 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15330 7798ee29fd39dda0a1ddcf2c2774bf56010b8536f888ef2693b51a4b8b59e21d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/d1-11-case1-A && node d1-test.mjs)
INJECTED_A_ONLY_FAILURE
test_exit_code[A]=1
===== B dir: /tmp/d1-11-case1-X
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
./BRACE-PHYSICS-DESIGN.md 15485 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15330 7798ee29fd39dda0a1ddcf2c2774bf56010b8536f888ef2693b51a4b8b59e21d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/d1-11-case1-X && node d1-test.mjs)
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
MATCH ./BRACE-PHYSICS-DESIGN.md 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
MATCH ./README.md c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
MATCH ./TECHNICAL-STATUS.md c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
MATCH ./WINDOWS-CHECKLIST.md dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
MATCH ./creator-adapter/D1CreatorAdapter.ts d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
MATCH ./d1-core.ts f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
MATCH ./d1-test.mjs 7798ee29fd39dda0a1ddcf2c2774bf56010b8536f888ef2693b51a4b8b59e21d
MATCH ./evidence/node-test-evidence.txt 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
comparison_result: ALL_MATCH
===== final summary
test_exit_code[A]=1
test_exit_code[B]=0
file_list_mismatch=0
sha_mismatch=0
FAIL_REASON: A node test failed (exit 1)
final_result: FAIL
final_exit_code=1
```
场景 1 最终退出码: 1

### 场景 2：仅 B Node 测试失败（两副本注入同一行、仅 cwd 以 -B 结尾时退出1，文件列表与SHA保持一致）
命令: INVENTORY_A=/tmp/d1-11-case2-X INVENTORY_B=/tmp/d1-11-case2-B bash /home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/project-management/inventory-d1.sh
```
inventory_time: 2026-12-13T13:22:39+00:00
node_version: v24.22.1
===== A dir: /tmp/d1-11-case2-X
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
./BRACE-PHYSICS-DESIGN.md 15485 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15330 6b5f7c275e0126b7f2b4be5fdab422efde0507171f2e92d45d389a492ff30367
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/d1-11-case2-X && node d1-test.mjs)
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
===== B dir: /tmp/d1-11-case2-B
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
./BRACE-PHYSICS-DESIGN.md 15485 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15330 6b5f7c275e0126b7f2b4be5fdab422efde0507171f2e92d45d389a492ff30367
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/d1-11-case2-B && node d1-test.mjs)
INJECTED_B_ONLY_FAILURE
test_exit_code[B]=1
===== sha256 per-file comparison A vs B
file_list: IDENTICAL
MATCH ./BRACE-PHYSICS-DESIGN.md 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
MATCH ./README.md c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
MATCH ./TECHNICAL-STATUS.md c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
MATCH ./WINDOWS-CHECKLIST.md dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
MATCH ./creator-adapter/D1CreatorAdapter.ts d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
MATCH ./d1-core.ts f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
MATCH ./d1-test.mjs 6b5f7c275e0126b7f2b4be5fdab422efde0507171f2e92d45d389a492ff30367
MATCH ./evidence/node-test-evidence.txt 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
comparison_result: ALL_MATCH
===== final summary
test_exit_code[A]=0
test_exit_code[B]=1
file_list_mismatch=0
sha_mismatch=0
FAIL_REASON: B node test failed (exit 1)
final_result: FAIL
final_exit_code=1
```
场景 2 最终退出码: 1

### 场景 3：文件列表不一致（B 多 EXTRA-ONLY-IN-B.txt，A/B 测试均应通过）
命令: INVENTORY_A=/tmp/d1-11-case3-A INVENTORY_B=/tmp/d1-11-case3-B bash /home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/project-management/inventory-d1.sh
```
inventory_time: 2026-12-13T13:22:40+00:00
node_version: v24.22.1
===== A dir: /tmp/d1-11-case3-A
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
./BRACE-PHYSICS-DESIGN.md 15485 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15240 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/d1-11-case3-A && node d1-test.mjs)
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
===== B dir: /tmp/d1-11-case3-B
--- find . -type f | sort
./BRACE-PHYSICS-DESIGN.md
./EXTRA-ONLY-IN-B.txt
./README.md
./TECHNICAL-STATUS.md
./WINDOWS-CHECKLIST.md
./creator-adapter/D1CreatorAdapter.ts
./d1-core.ts
./d1-test.mjs
./evidence/node-test-evidence.txt
--- stat + sha256sum (per file, sorted)
./BRACE-PHYSICS-DESIGN.md 15485 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
./EXTRA-ONLY-IN-B.txt 6 65110ea3b8b62b0c09742c368bf1527f0978b06dff7a1371ef7b4c98e244d91a
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15240 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/d1-11-case3-B && node d1-test.mjs)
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
--- /tmp/tmp.AWhdTeFagS	2026-12-13 13:22:40.888490412 +0000
+++ /tmp/tmp.7kWtoL2miU	2026-12-13 13:22:40.891490412 +0000
@@ -1,4 +1,5 @@
 ./BRACE-PHYSICS-DESIGN.md
+./EXTRA-ONLY-IN-B.txt
 ./README.md
 ./TECHNICAL-STATUS.md
 ./WINDOWS-CHECKLIST.md
file_list: DIFFER
MATCH ./BRACE-PHYSICS-DESIGN.md 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
MATCH ./README.md c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
MATCH ./TECHNICAL-STATUS.md c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
MATCH ./WINDOWS-CHECKLIST.md dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
MATCH ./creator-adapter/D1CreatorAdapter.ts d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
MATCH ./d1-core.ts f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
MATCH ./d1-test.mjs 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
MATCH ./evidence/node-test-evidence.txt 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
comparison_result: MISMATCH_FOUND
===== final summary
test_exit_code[A]=0
test_exit_code[B]=0
file_list_mismatch=1
sha_mismatch=0
FAIL_REASON: file list mismatch
final_result: FAIL
final_exit_code=1
```
场景 3 最终退出码: 1

### 场景 4：文件列表一致但 SHA 不一致（B 的 README.md 追加一行，A/B 测试均应通过）
命令: INVENTORY_A=/tmp/d1-11-case4-A INVENTORY_B=/tmp/d1-11-case4-B bash /home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/project-management/inventory-d1.sh
```
inventory_time: 2026-12-13T13:22:40+00:00
node_version: v24.22.1
===== A dir: /tmp/d1-11-case4-A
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
./BRACE-PHYSICS-DESIGN.md 15485 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15240 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/d1-11-case4-A && node d1-test.mjs)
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
===== B dir: /tmp/d1-11-case4-B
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
./BRACE-PHYSICS-DESIGN.md 15485 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
./README.md 4994 4ec3f519f77d836b5b7ba8df5d415fb8e0b3fd10acf564a4aac01b6f5341d45c
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15240 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/d1-11-case4-B && node d1-test.mjs)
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
MATCH ./BRACE-PHYSICS-DESIGN.md 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
MISMATCH ./README.md A=c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5 B=4ec3f519f77d836b5b7ba8df5d415fb8e0b3fd10acf564a4aac01b6f5341d45c
MATCH ./TECHNICAL-STATUS.md c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
MATCH ./WINDOWS-CHECKLIST.md dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
MATCH ./creator-adapter/D1CreatorAdapter.ts d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
MATCH ./d1-core.ts f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
MATCH ./d1-test.mjs 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
MATCH ./evidence/node-test-evidence.txt 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
comparison_result: MISMATCH_FOUND
===== final summary
test_exit_code[A]=0
test_exit_code[B]=0
file_list_mismatch=0
sha_mismatch=1
FAIL_REASON: sha256 mismatch
final_result: FAIL
final_exit_code=1
```
场景 4 最终退出码: 1

### 场景 5：正常情况（两副本与真实工作目录一致）
命令: INVENTORY_A=/tmp/d1-11-case5-A INVENTORY_B=/tmp/d1-11-case5-B bash /home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/project-management/inventory-d1.sh
```
inventory_time: 2026-12-13T13:22:41+00:00
node_version: v24.22.1
===== A dir: /tmp/d1-11-case5-A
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
./BRACE-PHYSICS-DESIGN.md 15485 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15240 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/d1-11-case5-A && node d1-test.mjs)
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
===== B dir: /tmp/d1-11-case5-B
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
./BRACE-PHYSICS-DESIGN.md 15485 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
./README.md 4968 c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
./TECHNICAL-STATUS.md 3498 c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
./WINDOWS-CHECKLIST.md 2299 dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
./creator-adapter/D1CreatorAdapter.ts 9892 d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
./d1-core.ts 15895 f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
./d1-test.mjs 15240 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
./evidence/node-test-evidence.txt 3059 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
--- test: (cd /tmp/d1-11-case5-B && node d1-test.mjs)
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
MATCH ./BRACE-PHYSICS-DESIGN.md 35092c879ac65a83020d85f46618fbd4d564f15370ff07bd307215a0c53df6e4
MATCH ./README.md c47e9eb710599dc005747d694568ad1accf5863c195ee913e9e4f351d41034f5
MATCH ./TECHNICAL-STATUS.md c9eb6b5575e91f2a22a25a9c4fd079f6fba819a1152e24622897be0ba9d2d2fe
MATCH ./WINDOWS-CHECKLIST.md dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1
MATCH ./creator-adapter/D1CreatorAdapter.ts d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac
MATCH ./d1-core.ts f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010
MATCH ./d1-test.mjs 4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d
MATCH ./evidence/node-test-evidence.txt 1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200
comparison_result: ALL_MATCH
===== final summary
test_exit_code[A]=0
test_exit_code[B]=0
file_list_mismatch=0
sha_mismatch=0
final_result: PASS
final_exit_code=0
```
场景 5 最终退出码: 0
