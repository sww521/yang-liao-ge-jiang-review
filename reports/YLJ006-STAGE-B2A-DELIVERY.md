# YLJ-006 Stage B2a Delivery
Basis: plan 7107bed24818dd9914120b2cbaca3e1c5d7e7e08; B1 baseline 579f16cf9a4405359942a20998e82bfe9eabc29b (ZIP sha256 1d2b7247... verified).
Implemented: speed-scaled move bob; start/stop pitch; turn roll; jump-up/fall pitch; B total switch + single switches in solver; baseline-relative absolute visual transform; landing yields to B1; NaN/clamp/deadzone guards.
Ear micro-motion: DISABLED (sampling order unverified in Creator; setEar forced false, E2 item 15).
Not changed: physics root/RigidBody/Collider/params, speed/jump/grounded, scene/Prefab/GLB/Meta, camera, B1 idle/landing logic.
Files changed vs B1: SheepAnimController.ts (appended pure B2aProcedural), GreyboxMain.ts (feed+apply+B key), evidence/test-stage-b1.js (export-strip compat), new evidence/test-stage-b2a.js, README/guide/diff/log/SHA256SUMS.
E2: B2a 19/19 PASS exit=0; B1 regression 25/25 PASS. E2 is logic only, not Creator E3.
ZIP: reports/yang-liao-ge-jiang-STAGE-B2A.zip 218163 bytes sha256 dc357dfc9d20ef939e2d39053f39c0928ed4d94ead17cebbefb848b2c38233b5, top folder, 55 files.
Gemini 3.8-flash second opinion adopted: clamp envelope, dt clamp, ground/air attenuation, ear order caution. Skills: code-quality-gate, code-review-and-quality, cocos-creator-mobile-game, game-visuals, physics-tuning (zero physics tuning).
Rollback: B key off restores B1 behaviour; full rollback = B1 ZIP.
Pending: ChatGPT code+E2 review; no Creator E3 yet; ear unverified.
