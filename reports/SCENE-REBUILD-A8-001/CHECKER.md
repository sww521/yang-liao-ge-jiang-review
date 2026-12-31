# 检察官逐条核对表 YLJ-SCENE-REBUILD-A8-001
1. 逐文件逐行查：build_scene.py 地形/路线/水系/植被/道具/导出段逐段读，verify_scene.py 全文；结果：抓桥东落点断差、广场陡坡，已修。
2. 证据来源：路线坡度/区域高程/海岸变异为脚本实测 E2；14 图为 Blender Cycles 渲染 E2；GLB 结构为独立解析 E2；Creator E3/微信 E4/玩家 E5 UNVERIFIED，不跨级。
3. 失败分支：校验 FAIL 时停渲染先修地形；Hy3D 下载中断重试并核字节；服务重启打断渲染后重跑，不拿半成品图充数。
4. 失败不被覆盖：verify.log 保留修复前 FAIL 记录于台账，修复后全绿另行记录。
5. 失败向上传播：GLB 缺失时 verify exit=1；道具缺失时脚本打印 HY3D_MISSING 不静默。
6. 异常二次抛错：校验脚本异常直接 FAIL 退出，不插值不可信 message。
7. 测试替身层级：高度函数直测证明地形数学，不证明 Creator 碰撞/手感；GLB 解析证明结构，不证明帧率。
8. 参数裁决依据：坐标/高度/坡度/相机均为候选 PROPOSED，OPEN 未冻结；羊高 1.15 米为既有参照。
9. 状态生命周期：候选状态由本报告设置，用户/ChatGPT 裁决后才变更；仓库与工作台同步。
10. 生产测试共用实现：verify 与 build 共用同一 ground_h/route_data，不手动重写。
机器门禁：verify_scene.py exit=0（ALL PASS）；故障注入坏 GLB 被检出。
