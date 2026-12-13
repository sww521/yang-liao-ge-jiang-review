# D1技术设计(方案阶段,未实施)
工程身份:审查仓库review公开;沙盒yang-liao-ge-jiang-v2-next-test临时;正式工程冻结待本机核实;v1.1.4测试工程禁碰
运动方案比较:CharacterController稳定坡面台阶好浮台需同步;Kinematic可控顶撞冲量自管;Dynamic真实但不稳穿透;推荐混合Kinematic+冲量层
状态机Idle-Move-Brace-Burst-Airborne-Landing-Recover单控制权
顶撞冷却650边沿结算;犟住方向当前触点错误不积气;爆发耗一次持续碰撞扫掠;跳跃地面检测空中控制落地缓冲
文件计划/测试计划A-G分级/故障注入清单见展开;未验证Creator/微信/真机
补全:工程身份表逐项/四方案十维比较表/状态转换表/顶撞犟住爆发跳跃规则细则/文件级计划路径接口风险/自动化13项断言/故障注入8项/证据A-G/未验证清单
