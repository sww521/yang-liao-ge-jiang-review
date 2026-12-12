# 工程包核验材料（提交92b75763）
原始日志见 VERIFY.log：unzip -t 21项（含6目录项）全部OK，No errors；ZIP 10473字节 SHA256 8997edec70bb31dad8068fab7150a663908a6214c68ce65e6c48915b3a9ffb16，与提交92b75763上传的同一文件（本地生成后直接上传，未再改动）。
全新空目录解压：15文件（目录项不计数），总15776字节，逐项路径/大小/SHA256见日志；main.scene及meta、脚本及meta、project/package/settings、测试均存在可读，无空文件。
核心源码：ZIP解压 core.ts 0f25e663d283147752c4cad03c5aceb730a671114415b1c4984f6b93a23f4c57，Sandbox.ts 6dd54ff0f3ee47e3cd51b89ff954cbc1c66722f706d584cb8ff6561b4b505dfc；与仓库ee005f01对应文件哈希逐项比较见提交说明（本地副本同源推送）。
反向审查：非旧ZIP（删后重生成）、空目录解压、无缺失空文件、目录项未重复计数。
未验证：Creator/微信开发者工具/真机。不宣布验收通过。
