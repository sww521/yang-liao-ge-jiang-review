# FI-08/09/10 逐项报告
## FI-08 真实箱子位置
脚本 q12-fi08-real.mjs 调用 Sandbox.tryTopHit 真实移动,before1.2 after5.2断言box.x=5.2 PASS exit0;篡改impulse4→9 after10.2 AssertionError FI08 box.x位移 exit1(fi08-fail.log);恢复5.2 PASS。理由:断言读运行后box.x非常量。
## FI-09 真实收益+门禁
脚本 q12-fi09-real.mjs 真实topContact首次8持续0再结算7.5 qi合计15.5断言 exit0(fi09-pass.log);删持续0断言 exit1 AssertionError FI09清单(fi09-mut.log)。理由:收益值真实调用,清单抓住删断言。
## FI-10 门禁SHA
独立校验 q12-fi10-verify.mjs 固定SHA1223aedd... 正常exit0(fi10-pass.log);篡改门禁SHA014742f7 AssertionError exit1(fi10-fail.log);恢复exit0。理由:预期SHA独立固定不读被测自报。
未完成:推仓库(用户叫停)、Creator/微信/真机、ChatGPT复审。
## 补:Diff/命令/日志索引
FI08 Diff: Sandbox impulse burst?4:1.5 → burst?9:1.5; 命令 node fi08.mjs; 日志 fi08-fail.log exit1; 脚本 q12-fi08-real.mjs
FI09 Diff: 删除 executed.push持续0+assert行; 命令 node q12-fi09-real.mjs; 日志 fi09-pass.log exit0 fi09-mut.log exit1
FI10 Diff: q12-gate2.mjs FI10→FI10X; 命令 node q12-fi10-verify.mjs q12-gate2.mjs; 日志 fi10-pass.log exit0 fi10-fail.log exit1 fi10-restore.log exit0
