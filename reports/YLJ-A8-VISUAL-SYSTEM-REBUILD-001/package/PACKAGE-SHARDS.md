# 全量包分片说明
全量 ZIP（99 文件，含 Blender 源/GLB/Creator 包/全部渲染与证据）28,013,438 字节，SHA256 f3818f8f3aef3c9b84fc4a93beb5c58cc5856e479915596a3010e427fe388d04。超 GitHub 网页单文件上限，拆 2 分片同目录：
- YLJ-A8-VISUAL-SYSTEM-REBUILD-001-full.zip.part00 14,680,064 字节 SHA256 50ea73993ba94bc1bd4c6337b4d58f9e27d63975946357b7a03f9df801ac8e59
- YLJ-A8-VISUAL-SYSTEM-REBUILD-001-full.zip.part01 13,333,374 字节 SHA256 ff6bed76a665aaf2d62283956d6758446a4be955c1c121f855f1d4e9f27cdfab
合并：cat part00 part01 > full.zip，核对合并 SHA256 后解压。本说明文件本身不在 ZIP 内（ZIP 生成于本说明之前），其余文本文件同时以明文入仓便于审查。
