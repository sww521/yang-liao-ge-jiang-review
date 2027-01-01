# 羊参照完整子树排除报告（CLOSE-004）
生成 2027-01-01T09:30:48+08:00。最终 GLB 6231684 字节 SHA256 7067bb3cbda3b2826da40382bc887688ac5b602d98a1020801bd7a17fe043608。

## 真实层级（构建日志实证）
import_hy3d 把羊 GLB 根节点挂到空物体下，导入对象共 5 个 + 空物体：
hero_sheep_scale_ref_NOT_IN_SCENE_GLB → SheepRig → HunyuanTrioSheep / Plaque / RedCord，另有 Icosphere。
构建日志：SHEEP_REF_TAGGED count=6；EXPORT_EXCLUDED_SHEEP_REF count=6（六个全排除，见 evidence/rebuild/clean-rebuild-final.log）。

## 旧过滤为何漏（根因）
旧 export_glb 只查 o.name.startswith("hero_sheep") 与直接父节点名。三个网格的直接父节点是 SheepRig，不是 hero_sheep，故全部漏进最终 GLB（CLOSE-003 法线日志 ROW HunyuanTrioSheep/Plaque/RedCord）。

## 修复
src/build_scene.py：import_sheep 导入后 tag_sheep_reference() 给根+全部后代打 ylj_sheep_reference 标记；export_glb 用 is_sheep_reference() 沿完整祖先链检查，任一祖先带标记即排除。只按标记/祖先排除，不按名字排除，同名独立场景对象不误删。不改正式主角羊资产、不改路线/机关/拓扑/玩法；羊仍在 Blender 构建场景中作比例参照渲染，只是不进导出 GLB。

## 测试
src/test_sheep_exclusion.py（纯 Python，bpy stub）覆盖任务书 4.3 七项+后加子对象：根/直接子/孙级/更深/最深/附件 Plaque/附件 RedCord 排除；同名独立 Plaque、同名独立根、正常场景对象及其子对象保留。先红（旧代码无此函数，exit 1）后绿（ALL PASS，exit 0），原始日志 sheep-reference-exclusion-test.log。

## 最终 GLB 独立核验
src/glb_inventory.py 解析最终 GLB 节点/网格/材质/贴图名，--forbid HunyuanTrioSheep,Plaque,RedCord,HunyuanTrioBaked,redcord 命中为空，exit 0。清单 final-glb-node-inventory.json：nodes=206 meshes=128 materials=28 images=11（CLOSE-003 为 209/129/31/14，羊的 3 节点/1 网格组/3 材质/3 贴图已消失）。Manifest sheep_reference_in_final_glb=false 与实际一致；source-input-manifest 羊 participates_in_final_glb=false。
注：creator-test 工程内 assets/sheep/sheep-candidate4-final.glb 是 Creator 侧独立比例参照资产，不在场景 GLB 内，未删除（删除会改变 E3 测试工程构成，非本任务授权）。
