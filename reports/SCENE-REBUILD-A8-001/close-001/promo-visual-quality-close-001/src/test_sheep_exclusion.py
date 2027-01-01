#!/usr/bin/env python3
"""CLOSE-004 sheep-reference subtree exclusion tests (pure python, bpy stubbed).

Covers task 4.3 cases 1-7: root / direct child / grandchild / deeper /
attachment must be excluded; same-name independent scene object and normal
scene objects must NOT be excluded. Exit 1 on any failure.
"""
import importlib.util, os, sys, types

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.modules.setdefault('bpy', types.ModuleType('bpy'))
_mu = types.ModuleType('mathutils'); _mu.Vector = object
sys.modules.setdefault('mathutils', _mu)
_spec = importlib.util.spec_from_file_location("bs", os.path.join(ROOT, "src/build_scene.py"))
bs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(bs)


class FakeObj:
    """Duck-typed Blender object: name, parent, children, ID-property dict."""
    def __init__(self, name, parent=None):
        self.name = name; self.parent = parent; self.children = []; self._props = {}
        if parent is not None:
            parent.children.append(self)
    def get(self, key, default=None):
        return self._props.get(key, default)
    def __setitem__(self, key, value):
        self._props[key] = value
    @property
    def children_recursive(self):
        out = []
        for c in self.children:
            out.append(c); out.extend(c.children_recursive)
        return out


def main():
    # Real imported hierarchy shape (verified from sheep-candidate4-final.glb
    # node tree + build_scene.import_hy3d parenting):
    # hero_sheep_scale_ref empty -> SheepRig -> HunyuanTrioSheep/Plaque/RedCord
    # plus bones under SheepRig. Deeper levels added to prove recursion.
    root = FakeObj("hero_sheep_scale_ref_NOT_IN_SCENE_GLB")
    rig = FakeObj("SheepRig", root)                      # direct child
    body = FakeObj("HunyuanTrioSheep", rig)              # grandchild
    plaque = FakeObj("Plaque", rig)                      # attachment
    cord = FakeObj("RedCord", rig)                       # attachment
    deep = FakeObj("DeepBoneChild", body)                # deeper than grandchild
    deeper = FakeObj("EvenDeeper", deep)                 # deepest
    # Same-name independent scene objects (NOT under the sheep root):
    scene_plaque = FakeObj("Plaque")
    scene_sheep_name = FakeObj("hero_sheep_scale_ref_NOT_IN_SCENE_GLB")
    trees = FakeObj("trees_merged")
    crate = FakeObj("crate_-36_-4_3.6", trees)

    if not hasattr(bs, "tag_sheep_reference") or not hasattr(bs, "is_sheep_reference"):
        print("FAIL build_scene lacks tag_sheep_reference/is_sheep_reference (pre-fix state)")
        return 1
    n = bs.tag_sheep_reference(root)
    print(f"TAGGED count={n}")
    cases = [
        ("1_root_excluded", root, True),
        ("2_direct_child_excluded", rig, True),
        ("3_grandchild_excluded", body, True),
        ("4_deeper_excluded", deep, True),
        ("4b_deepest_excluded", deeper, True),
        ("5_attachment_plaque_excluded", plaque, True),
        ("5b_attachment_cord_excluded", cord, True),
        ("6_same_name_independent_plaque_kept", scene_plaque, False),
        ("6b_same_name_independent_root_kept", scene_sheep_name, False),
        ("7_normal_scene_object_kept", trees, False),
        ("7b_normal_scene_child_kept", crate, False),
    ]
    fails = 0
    for name, obj, expected in cases:
        got = bs.is_sheep_reference(obj)
        ok = (got == expected)
        print(f"{'PASS' if ok else 'FAIL'} {name} expected_excluded={expected} got={got}")
        fails += 0 if ok else 1
    # Untagged child added later under a tagged ancestor must still be excluded
    # (ancestor-chain check, not only the tag on the object itself).
    late = FakeObj("LateAddedChild", deeper)
    got = bs.is_sheep_reference(late)
    print(f"{'PASS' if got else 'FAIL'} 8_late_child_under_tagged_ancestor_excluded got={got}")
    fails += 0 if got else 1
    print("SHEEP_EXCLUSION_TEST", "ALL PASS" if fails == 0 else f"FAIL {fails}")
    return 0 if fails == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
