# Skill Application — REFINE-003 (opened and applied, with stage)
- yang-blender-vegetation: opened pre-construction; density/avoidance/budget reporting applied.
- yang-blender-qa-render-check: opened at QA stage; same-camera before/after boards (left CLOSE-002, right REFINE-003), game-distance player_cam_start, defect grading in RESIDUAL-ISSUES, render != Creator/device evidence grading.
- yang-blender-uv-texture: opened at QA stage; procedural materials only, no image textures, material count 67 reported as Draw Call risk, no AO baked into base color, cobble/ground bake-to-texture listed as runtime path.
- yang-blender-asset-optimization: opened at QA stage; audit order package > Draw Call > faces; GN realized polys 1,424,659 vs CLOSE-002 734,029 flagged as visual-sample density not runtime budget; LOD/instancing/material-merge path in TECHNICAL-REPORT; estimates labelled, no device claim.
- yang-blender-export-cocos: opened at export stage; GLB structural subset, export_yup=True recorded, parse-back verification in verify_refine.py, Creator import UNVERIFIED.
- generated_video_reference_fidelity: opened at QA stage; promo feature checklist in PROMO-BREAKDOWN, sample labelled offline render not in-game look, shortfalls named in RESIDUAL-ISSUES, render throughput measured (~55s/frame local) before committing to full anim.
- game-visuals: opened; plastic-look roughness variation and focal silhouette checks applied in preview rounds.
- still-qa: opened; requires local VLM endpoint not available, substituted by direct visual inspection of contact sheets (stated, not claimed as VLM judge).
- myths-verification-before-completion / defect-discovery / proof_of_work: to be opened and executed at packaging stage before any completion claim.
Not applicable this round: yang-blender-rigging-animation/character-face (hero frozen candidate), yang-camera/touch-input/momentum-physics/enemy-ai (gameplay frozen), seedance/video-gen skills (no generated video), shader-gen (procedural nodes authored directly).
- myths-verification-before-completion: opened; AC list = task-book 17-item delivery + 12 final questions; no completion claim without fresh verify_refine.py run + fault injection red.
- defect-discovery: opened; defect population = RESIDUAL-ISSUES items each evidence-linked to image/stats; uncovered scope = Creator/WeChat/device/player.
- proof_of_work: opened; claim checklist in TASK-RESULT, manifest/SHA recomputation as checker, unverified items listed not deleted.
- yang-wechat-performance: opened; budget-first framing, Draw Call target 60 vs material count 67 flagged, estimates labelled, no device claim, sheep first-focus/red-signal constraints respected (red only plaza/spring).
- yang-blender-procedural-family: opened; isolation/SHA/no-overwrite discipline applied; ground-family batch generation itself not in scope this round.
