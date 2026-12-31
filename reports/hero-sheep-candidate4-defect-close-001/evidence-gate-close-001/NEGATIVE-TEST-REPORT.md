# 负面测试报告(16项真实执行)
每项独立临时副本注入、独立执行、完整日志 logs/negative/NN.log,JSON logs/negative-tests.json。09删登记图片与11报告加不存在引用为不同注入/检测路径。12为真实Blender 4.2.0进程执行render_evidence.py传不存在GLB,exit2。
|#|名称|注入|exit|结果|日志|
|---|---|---|---|---|---|
|01|GLB文件不存在|temp root: remove GLB symlink|2|PASS(检出)|logs/negative/01.log|
|02|GLB SHA256不匹配|temp root: flip one byte in GLB copy|2|PASS(检出)|logs/negative/02.log|
|03|源Blend文件不存在|temp root: remove blend symlink|2|PASS(检出)|logs/negative/03.log|
|04|Mesh缺失|independent mutated GLB copy: mesh_missing|2|PASS(检出)|logs/negative/04.log|
|05|权重NaN|independent mutated GLB copy: weight_nan|2|PASS(检出)|logs/negative/05.log|
|06|权重Infinity|independent mutated GLB copy: weight_inf|2|PASS(检出)|logs/negative/06.log|
|07|权重负值|independent mutated GLB copy: weight_negative|2|PASS(检出)|logs/negative/07.log|
|08|骨骼索引越界|independent mutated GLB copy: joint_oob|2|PASS(检出)|logs/negative/08.log|
|09|证据图片不存在|temp root: delete neck-left.jpg, reports unchanged|2|PASS(检出)|logs/negative/09.log|
|10|证据图片SHA256不匹配|temp root: flip byte in neck-left.jpg|2|PASS(检出)|logs/negative/10.log|
|11|报告引用不存在的图片|temp root: append nonexistent image ref to FINAL-REPORT.md copy, all images present|2|PASS(检出)|logs/negative/11.log|
|12|Blender真实渲染输入GLB不存在|pass nonexistent GLB path to render_evidence.py via Blender 4.2.0|2|PASS(检出)|logs/negative/12.log|
|13|动画时间戳重复|independent mutated GLB copy: time_duplicate|2|PASS(检出)|logs/negative/13.log|
|14|动画时间戳NaN|independent mutated GLB copy: time_nan|2|PASS(检出)|logs/negative/14.log|
|15|动画时间戳Infinity|independent mutated GLB copy: time_inf|2|PASS(检出)|logs/negative/15.log|
|16|动画时间戳乱序|independent mutated GLB copy: time_out_of_order|2|PASS(检出)|logs/negative/16.log|
恢复: 临时目录自动删除;最终GLB SHA 9f1c38728481a142c911f256b931640208fb9bad28618300244d1821816d6eb8;Blend SHA 3d0a69564da006ce456636d83e06b2c98c070b29c5c0dbf3d8bd77e89d4fc102;正向 exit 0。
