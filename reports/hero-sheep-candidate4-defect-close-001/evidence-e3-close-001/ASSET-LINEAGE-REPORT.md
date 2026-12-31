# ASSET-LINEAGE-REPORT
基线 HEAD 741b9f774857469fdf77343667aa1a357704b249
## 三资产（本地原件实测哈希）
- B 木牌定版候选 cabccd8f13b300324203a379382825f4a8b1d022467bca010895fd02b367f940，5495844字节，源Blend 9d0091097b827ac7782a559b0d242c861d02d715fc07fabf588d619ffedc839a
- A 原E3受测 e5e0dff156cddac11aac29ebb656ee8bfb7ff0d1dc38c2011d346fa2c1fea38a，5419324字节
- C 最终候选 9f1c38728481a142c911f256b931640208fb9bad28618300244d1821816d6eb8，5152652字节
## 继承链（数据证明，非外观推测）
cabccd(B) → A-REPAIR → repair2 → CHEST-TOPOLOGY → CHEST-BACKING(e5e0=A) → DEFECT-CLOSE九轮 → 9f1c(C)
即 C 从 A 继承，A 从 B 继承；木牌红绳在 B 已定版，后续链未整体替换模型。
## GLB差异对照（ASSET-LINEAGE-AUDIT.py 输出 ASSET-LINEAGE-DIFF.json）
三版共同：3 Mesh（Mesh_0主体/Cube木牌/cord或Torus红绳）、材质 HunyuanTrioBaked/wood/redcord、16骨同名同序（root spine chest neck head ear.L ear.R legFL shinFL legFR shinFR tail legBL shinBL legBR shinBR）、动画 SheepRigAction 48通道（16骨×位移/旋转/缩放）、属性 POSITION/NORMAL/TEXCOORD_0/JOINTS_0/WEIGHTS_0。
变化：主体三角 B22852→A22073→C22134（删铃铛簇、补面、重拓扑）；木牌三角 B188→A156→C156（A起稳定，C与A一致）；红绳三角 B1152→A1184→C1184（A起稳定）；贴图哈希逐版变化（缺陷贴图修复）；C导出顶点19293为拆分法线/UV接缝展开数，与Blender内11058顶点口径不同。
冻结未变：木牌「犟」+红绳设计、脸/角/耳/身体造型方向、16骨层级、48通道动画。无金铃铛恢复。
无法证明：逐顶点权重与B的完全一致性（九轮权重平滑/剥离已改局部权重，属缺陷修复范围）；Creator内表现（E3 UNVERIFIED）。
结论：继承关系成立，C=B木牌定版的后代，非整体替换。
