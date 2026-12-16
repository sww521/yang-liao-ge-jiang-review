# YLJ-006 Stage B2a Delivery (baseline-scale minimal fix)
Basis: plan 7107bed24818dd9914120b2cbaca3e1c5d7e7e08; B1 baseline 579f16cf9a4405359942a20998e82bfe9eabc29b; previous B2a 913c41dd2b2ed221641fc40dab08e507eb032078 and revision 35fac6405524002aacc3199dbe7bd18b83fd7316 retained in history.
This round: only the last baseline-transform fix. In GreyboxMain.ts onLandingFailureCleanup, hardcoded this.visual.setScale(1,1,1) replaced with runtime-captured this.visualBase.scale.x/y/z; log now prints the actual baseline scale. Cleanup order unchanged (landSquash=0 first, then scale restore; resume callback untouched). No other B2a behaviour changed. (Remaining setScale(1,1,1) in file is a newly created box node init, not sheep-visual.)
E2: added static check 13d (cleanup block uses visualBase.scale x/y/z, no unit scale, order landSquash before setScale).
E2 (logic only, not Creator E3): B2a 37/37 PASS exit=0; B1 regression 25/25 PASS exit=0. Fresh-unzip SHA256SUMS 46/46 OK, both tests re-run PASS.
Scope unchanged: no ear/tail/gait/charge/sprint/wall-squash; ear forced off. No physics/gameplay/scene/Prefab/GLB/Meta/camera/B1 logic change.
ZIP: reports/yang-liao-ge-jiang-STAGE-B2A.zip 222735 bytes sha256 586c82e7616e7a3f52c5bd7f44fb0938be47fd1606843b87e54d010b5b667865, top folder, 54 entries.
Guide: reports/YLJ006-STAGE-B2A-GUIDE.md (unchanged, also in ZIP evidence/).
Rollback: B key off restores B1 behaviour; full rollback = B1 ZIP.
Pending: ChatGPT final review; no Creator E3 yet; do not claim B2a passed.
