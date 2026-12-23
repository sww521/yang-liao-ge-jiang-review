# 05 Bullet物理与碰撞
基线HEAD f5cd0fd8fa1684c47305e3ea1c62bfe448fc2516（S3-02-01）；S3-01已通过。证据不跨级：E2≠E3≠E4≠E5。参数全TEST-ONLY未冻结。
场景：Static地面、Static ObstacleWall、DynamicCube（可观察碰撞物）、Dynamic胶囊羊（CCD开、angularFactor=0、allowSleep=false，TEST-ONLY）。真实接触靠onCollisionEnter/Exit日志，不用脚本改位置冒充碰撞（Reset恢复除外并日志）。E2只验逻辑与静态守卫；Bullet真实接触/不穿透/Reset恢复待用户Creator E3按G自动检查（groundContact/obstacleContact/noTunnel/cubeContact/stopped），当前未验证，不冒充E3通过。
