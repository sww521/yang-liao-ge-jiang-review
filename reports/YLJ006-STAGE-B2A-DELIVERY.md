# YLJ-006 Stage B2a Delivery (revision)
Basis: plan 7107bed24818dd9914120b2cbaca3e1c5d7e7e08; B1 baseline 579f16cf9a4405359942a20998e82bfe9eabc29b; previous B2a 913c41dd2b2ed221641fc40dab08e507eb032078 retained in history.
Revision fixes (ChatGPT退修三项):
1. Baseline rotation: runtime captureVisualBase(pos, quaternion, scale) validated; compose order q=qBase*qYaw(facing)*qPitch*qRoll; no visual Euler overwrite; B2a off = qBase*qYaw (B1 facing); exception disables B2a and restores exact baseline pos/rot/scale.
2. Bob continuity: phase resets to zero-crossing on entering move / landing start; amplitude envelope ramps bob in/out across stop/restart/jump/land/landing-end; no height jump (E2 item 18, frame delta <0.02).
3. E2 strengthened: keyframe assertions (jump/landing/resume frames), baseline capture/restore/composition order, startStop switch, repeat stop/start, abnormal input/state residue, total-off same frame; item 13 replaced with static source checks (apply block writes only sheep-visual; solver has no physics/node writes; no Euler overwrite).
Scope unchanged: no ear/tail/gait/charge/sprint/wall-squash; ear forced off (Creator sampling order unverified). No physics/gameplay/scene/Prefab/GLB/Meta/camera/B1 logic change.
E2 (logic only, not Creator E3): B2a 36/36 PASS exit=0; B1 regression 25/25 PASS exit=0. Fresh-unzip SHA256SUMS all OK, both tests re-run PASS.
ZIP: reports/yang-liao-ge-jiang-STAGE-B2A.zip 224173 bytes sha256 6c0ee1d476c603aeaee36630499eebff02f7beedfcd99a847048b7a38d219c15, top folder, 55 entries.
Guide: full Chinese zero-basis Creator guide (reports/YLJ006-STAGE-B2A-GUIDE.md, also in ZIP evidence/).
Rollback: B key off restores B1 behaviour; full rollback = B1 ZIP.
Pending: ChatGPT re-review; no Creator E3 yet; do not claim B2a passed.
