# 报告引用图片审计
final_gate.py解析8份报告.jpg引用(展开 neck-left/right.jpg、body-front/back/left/right.jpg 简写与 hoof-*-bottom.jpg 通配),逐项查存在/Manifest登记/SHA256/路径不逃逸。引用展开后 50 项,Manifest图片 35 张,全部通过见 logs/final-gate.json。09/10/11负面测试证明缺图/哈希不符/引用不存在均非零退出。
