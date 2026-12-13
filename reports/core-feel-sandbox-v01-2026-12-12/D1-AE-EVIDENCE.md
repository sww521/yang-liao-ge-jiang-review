# D1 A-E 技术实证报告（2026-12-13，本地未推送）

审查基准：D1-PRODUCT-BASELINE-REVIEW-2026-12-13（179行已完整阅读）；审查对象基准 commit 8c4b79f57c374e682f2719e0c56586fd81be9a02。本轮只修订文档+隔离沙盒 Node 实证，未改正式工程、未碰 v1.1.4、未推送、不宣布 D1 通过。

## 环境与命令【自动化测试确认，Node 层 B 级】
- Node v24.22.1，直接 import 隔离沙盒原始 core.ts（类型剥离，无复制转译）；core.ts SHA-256 5d6836a3c0daca8542155f8cdeaf44a496abe52b03aa45e07e643c9691cbfd0e（运行前后一致，未改源码）
- 脚本 D1-NODE-TEST.mjs SHA-256 6f1e2e22a4a93ac1dec9ca5d5cfcf5a9f823117ba648dff7b87a1669e60bc96e
- 原始输出 D1-NODE-EVIDENCE.txt（107行）SHA-256 94abdb78eb89b2116362c16fc8c9e6807a6df8283d425dc6bbb1bfbf8e315c8a
- 命令 `node /tmp/d1-node-test.mjs`，退出码 0，SUMMARY pass=66 fail=0 gapsObserved=4（父级复跑一致）

## Node 断言实测值
- CFG冻结：topCooldownMs=650 friction=2.2 maxSpeed=18 qiMax=100 fieldQiCap=40 burstImpulse=16 topImpulse=6 精确相等
- Q12：首次边沿8、持续0/0、脱离0、再接触7.5、合计15.5、第三次7
- 爆发：100→0耗100不返、vel.x=16、burstUntil=now+600、重复爆发拒绝不重复消耗、99拒绝不消耗、add封顶100
- 650ms冷却：t=1000接受vel6、t=1649拒绝不变、t=1650接受vel12
- resistEffective：反向true、同向/无方向/无外力/垂直/cos=-0.5边界false、cos=-0.6 true
- dt切分(v0=10,1s)：20fps pos3.8236/30fps3.8954/60fps3.9682/120fps4.0049/解析4.0418；|pos30-pos60|=0.0727≤容差0.10；|vel差|≤1e-9；20vs60差0.1446>0.10证明可变dt非帧率无关
- 防穿透：爆发速16 dt0.5撞薄箱停x=3.05 vel0未穿箱心；maxSpeed18 dt1/20停x=0.4 vel0；dt0不移动
- 复位保留气：core无reset函数（导出检查0个），手动模拟qi保留37.5——逻辑层模拟非源码证据
- fieldQiCap历史：单场封顶40再入0、双场各40合计80、重入衰减12→6（§2.7历史规则不升格）

## 4处缺口（不计pass，退出码0≠规格全符合）
1. topContact本身无650ms门控（无时间参数，立即再接触得7.5），统一门控靠调用方，core API不强制
2. 无固定时间步累加器/补算钳制，Sandbox update传帧dt，固定步策略未证明
3. 无爆发扫掠函数，collideStep仅子步推挤，路径中途碰撞/多目标排序/去重未证明
4. 复位未在core实现，仅模拟

## A-E 分级（如实，不跨级）
- A Motor路线：未验证（无CharacterController vs自写Motor Creator实测，斜坡台阶微信性能无证据）
- B 运动学推Dynamic木箱：未验证（collideStep为代码AABB推挤，无Dynamic刚体真实受力）
- C 固定步与高速：部分（dt一致性+防穿透Node数值；固定步/掉帧/暂停恢复未证明）
- D 新输入原型：未验证（左摇杆+右三按钮新模型不存在于现源码，测的是旧逻辑方向判定）
- E 自动化证据：Node部分完成（命令/退出码/原始输出/SHA如上）；Creator截图录屏、微信开发者工具、真机全部未验证（本机无Creator）

## 未完成与风险
Creator 3.8.6实测、Dynamic木箱、固定步累加器、爆发扫掠、复位实现、新输入原型、微信构建真机、性能包体实测均未完成；长期犟气资源枯竭风险（旧封顶40）待产品设计。下一步按审查§7：修订方案送ChatGPT审核→A-E计划→隔离原型实测，审核前不合并正式工程。
