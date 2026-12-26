# 15-E3-CLOSURE-v13 新 BUILD Creator 实测判定材料

实测身份：Creator 3.8.6 编辑器预览，场景 Integration.scene，BUILD
E3-CLOSURE-v13，实测人员用户本人，2026-12-26 16:06–16:13。
原始日志原样归档：evidence-e3-closure/E3-raw-log-E3-CLOSURE-v13-20261226-1606.txt
1113 行，148019 字节，SHA256
fec6a0a31b50d0f01ebc5ded33a22646219369bc4c205317a918d358e4f0d1f7。
本材料只整理证据，E3 最终判定归老登（ChatGPT）与用户，不自宣通过。

## 逐项证据（日志行号为归档文件行号）
- BulletWorld：ENV physicsWorld=BulletWorld fixedTimeStep=0.0166667。
- 六 Clip 先于 READY：L32 [CLIPS] prefab=idle/charge/sprint/landing/
  respawn_sheepish/intro missing=none duplicates=none；L34
  [CLIPS] verified=六个 count=6；L37 才 [READY] qi=60 mode=idle。
  全程无 ANIM-LOAD-FAIL。
- idle 实际播放：READY mode=idle，[ANIM] state=idle 共 22 次切换记录。
  甩头（respawn_sheepish）本 BUILD 未接播放触发，只有资源存在核验；
  羊是否甩头属现场观察，日志不证明。
- 跳跃落地：IMPULSE kind=jump ×2，[LAND] ×2。
- 撞墙不穿透不涨气：WestBlock 接触 sheepPos x≈-3.65~-3.67 不再深入，
  topHit=disabled，qi 不变。
- 爆发方向：左 vx=-8.00、右 vx=8.00、后 vz=8.00、朝前 vz=-8.00，
  共 9 次爆发 IMPULSE，方向与键盘/朝向一致。
- R 重置：HARD-RESET syncOk=true ×8，每次 READY after-reset。
- 动画切换：idle 22 次、sprint 9 次、charge 2 次状态记录。
- 摇杆：joystick 输入记录 6 条；方向手感属现场观察。

## 边界
topHit:null 关闭、撞墙零收益、OPEN-14 不变、正式初始犟气 30
（隔离 qi=60 测试参数）、正式工程零修改、E4 未授权未验证。
普通移动无 walk 动画仍为步态 OPEN。

## 最终判定（2026-12-26）
用户转达：E3 通过。本轮 YLJ-FORMAL-INTEGRATION-V13-E3-CLOSURE-001
正式收口。E4 未授权，正式集成未授权，topHit:null 继续关闭，
OPEN-14 不变，正式工程零修改。下一步等用户/老登任务书。
