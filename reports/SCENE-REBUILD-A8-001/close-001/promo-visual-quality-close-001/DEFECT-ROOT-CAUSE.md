# 缺陷根因报告 — YLJ-A8-PROMO-VISUAL-QUALITY-CLOSE-001

基线：A8 Creator E3 基线 `fe98be430056a28790feb2432b6340c6c4391186`；执行时最新 HEAD `d39867b8c65b066106c5b09792b905bf1daa7fea`（CREATOR-E3-001 二进制证据提交，fe98 为其祖先，A8 源资产未被后续提交修改）。
已知问题依据：`reports/SCENE-REBUILD-A8-001/close-001/creator-e3-001/CREATOR-E3-REPORT.md` 第 6 节（树冠与部分岩石发黑、深色块看着悬空）。

## P0-01 / P0-02 树冠、岩石发黑 — 同一根因：合并几何面绕序反转

- 对象：`trees_merged`、`bushes_merged`、`rocks_merged`、`far_islands_merged`（均为 `src/build_scene.py` 的 `Builder.blob()` 合并顶点色几何，材质 `veg_vcol`）。
- 排查：法线/面方向、材质基础色/粗糙度/金属度、顶点色、AO、阴影、色彩空间、GLB 导出前后逐项核对（`src/audit_normals.py` 解析修复前 `scene-a8-opt.glb`）。
  - 材质正常：`veg_vcol` rough 0.90、metal 0、doubleSided True；顶点色无近黑值（dark_vcol=0）。
  - 面方向异常：按连通分量逐面核对面法线与分量质心外向——
    - trees_merged：6447/6522 面向内（98.9%）
    - bushes_merged：1199/1210 面向内（99.1%）
    - rocks_merged：1800/1806 面向内（99.7%）
    - far_islands_merged：1208/1210 面向内（99.8%）
  - 根因：`blob()` 旧绕序 `(a, b, b+seg, a+seg)` 使面法线指向球心。Blender Cycles 双面着色掩盖了问题（离线图正常），Cocos Creator 按法线受光，法线背离阳光/天空 → 整片发黑。这解释了「Blender 里好看、Creator 里黑」。
- 修复：绕序改为 `(a, a+seg, b+seg, b)`（向外）；同时给 blob 加顶点色半球渐变（顶部暖亮、底部保留 0.66 系数不压黑）、岩石顶部苔藓混色；草叶改交叉双片+法线强制向上（旧单三角法线随机朝向，Creator 里呈黑刺）。
- 验证：修复后 GLB 同脚本审计 inward_frac 见 evidence/audit-after.log（须 <0.05）；Creator 实机复验待用户 Windows 执行，未实测前不宣称 E3 通过。

## P0-03 深色悬空块 — 三类来源逐项定位

1. 瀑布面上的岩石：旧散布允许岩石落在瀑布走廊（x -9..5, y 7..23）与陡坡上，修复前全景图可见两块灰岩压在瀑布水帘上；Creator 中因内向法线变黑块、像悬空。修复：瀑布走廊/池塘/湿地/上游湖禁放岩石；坡度门槛（内陆 slope>0.85 拒绝）；足迹支撑检查（四向地面落差 >0.9×半径拒绝）；基座下沉（中心 h+0.16s）。
2. 黑树冠/黑灌木团块：同 P0-01，修复后恢复绿色分层。
3. 黑草刺/芦苇尖：单三角叶片法线随机，修复为交叉片+向上法线+基暗尖亮渐变。
- 未采用隐藏对象：所有对象保留并修复，岩石数量变化来自支撑检查拒绝无支撑位置（135 块落地，见构建日志 ROCKS_PLACED）。

## 残余风险
- Creator 运行时光照与 Cycles 不同，最终黑/亮判定以用户 Windows Creator 3.8.6 复验录像为准（E3 未验证）。
- Hy3D 道具（晨钟亭/水闸/鹅/集市摊/花车）为单网格烘焙贴图，其法线由生成服务产出，未发现整片发黑；近景图供 Gemini/用户裁决。

## CLOSE-004 四项根因与修复（2027-01-01T09:30:48+08:00）
1. 羊泄漏：旧导出过滤只查对象名+直接父节点，SheepRig 下的 HunyuanTrioSheep/Plaque/RedCord 全漏。修复为导入整子树打标记+导出祖先链排除，正反测试通过，最终 GLB 无残留。
2. 负测假注入：旧第5项环境变量伪造、第9项截断 ZIP、ZIP 只查第一份 GLB。修复为真实注入（破坏 gate 使套件真失败+总门禁读实际退出码；有效 ZIP 内替换一份旧 GLB）与 ZIP 全量哈希。
3. 456 面差异：dedup 合并共享 Mesh 分组非确定，按 Mesh 计差 456、按节点计同为 154315，逐阶段数据证明，非几何差异。
4. 非流形边：simplify 塌陷产生（导出/weld 为 0），顶点分裂修复到全场景 0，几何位置集合哈希不变。
详见 evidence/export、evidence/rebuild、evidence/topology、evidence/negative-tests。