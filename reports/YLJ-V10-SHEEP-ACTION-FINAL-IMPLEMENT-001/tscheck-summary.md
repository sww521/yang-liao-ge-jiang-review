# TypeScript 桩检查摘要
- Node v24.22.1，TypeScript 6.0.3，命令与配置见 tscheck-command.txt，原始输出见 tscheck.log，exit_code=0。
- 配置 tscheck/tsconfig.json 镜像 ZIP 内工程 tsconfig（strict=false、experimentalDecorators、skipLibCheck），入口 SheepV4Bootstrap.after.ts，桩声明 tscheck/cc.d.ts。
- 限制：这是 TypeScript 静态类型检查，不等于 Cocos Creator 3.8.6 真实编译。
- 历史问题：上一轮 tscheck.log 为 0 字节（tsc 成功无输出、日志未记录命令），本轮已补齐命令/版本/配置/退出码。
