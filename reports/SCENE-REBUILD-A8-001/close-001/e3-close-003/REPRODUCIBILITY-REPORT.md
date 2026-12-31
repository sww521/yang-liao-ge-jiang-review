# 复现报告
已交付：最终Blend、GLB、图片、审计JSON。
可独立复跑：src/audit_bridge.py、src/audit_coastline.py、src/verify_scene.py、src/negative_tests.py（纯Python，按交付目录定位）。
需外部依赖：src/build_scene.py 需Blender 4.2 + props/bell.glb、props/sluice.glb、props/goose.glb + creator/assets/sheep/sheep-candidate4-final.glb，依赖文件已纳入包并登记SHA256。缺依赖明确失败不返回PASS。
