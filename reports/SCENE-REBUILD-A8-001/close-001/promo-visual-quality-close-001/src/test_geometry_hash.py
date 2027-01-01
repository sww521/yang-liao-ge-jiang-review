#!/usr/bin/env python3
"""CLOSE-005 geometry-hash tests for repair_nonmanifold.tri_position_hash.

Required behaviour (task book problem 2):
  normal vertex split            -> hash unchanged
  one vertex coordinate changed  -> hash changes
  XYZ components swapped         -> hash changes
  triangle vertex combination    -> hash changes
  triangle added/removed         -> hash changes
  triangle order changed only    -> hash unchanged
Exit 0 = all pass, 1 = any fail.
"""
import sys

import numpy as np

from repair_nonmanifold import tri_position_hash

POS = np.array([[0., 0., 0.], [1., 0., 0.], [0., 2., 0.], [0., 0., 3.],
                [1., 2., 3.], [4., 0., 1.]], dtype=np.float64)
TRI = np.array([[0, 1, 2], [1, 3, 4], [2, 4, 5]], dtype=np.int64)

results = []


def check(name, cond):
    results.append(cond)
    print(f"{'PASS' if cond else 'FAIL'} {name}")


def main():
    base = tri_position_hash(POS, TRI)
    # 1. Normal vertex split: duplicate vertex 1 (same position), retarget
    #    one triangle to the copy. Geometry identical -> hash unchanged.
    pos2 = np.vstack([POS, POS[1]])
    tri2 = TRI.copy(); tri2[1, 0] = len(POS)
    check('vertex_split_hash_unchanged', tri_position_hash(pos2, tri2) == base)
    # 2. One vertex coordinate changed.
    pos3 = POS.copy(); pos3[4, 1] += 0.5
    check('coordinate_change_hash_changes', tri_position_hash(pos3, TRI) != base)
    # 3. XYZ components swapped on one vertex (1,0,0)->(0,1,0) style swap
    #    that keeps the flat 9-number multiset of its triangle identical:
    #    vertex (1,2,3) -> (3,2,1) inside triangle (1,3,4).
    pos4 = POS.copy(); pos4[4] = [3., 2., 1.]
    check('xyz_swap_hash_changes', tri_position_hash(pos4, TRI) != base)
    # 4. Triangle vertex combination changed (same vertices, regrouped).
    tri5 = np.array([[0, 1, 3], [1, 2, 4], [2, 4, 5]], dtype=np.int64)
    check('vertex_combination_hash_changes', tri_position_hash(POS, tri5) != base)
    # 5. Triangle removed / added.
    check('triangle_removed_hash_changes', tri_position_hash(POS, TRI[:2]) != base)
    tri6 = np.vstack([TRI, [[0, 3, 5]]])
    check('triangle_added_hash_changes', tri_position_hash(POS, tri6) != base)
    # 6. Triangle order changed only (and vertex order inside a triangle).
    tri7 = np.array([[5, 4, 2], [0, 2, 1], [4, 1, 3]], dtype=np.int64)
    check('order_only_hash_unchanged', tri_position_hash(POS, tri7) == base)
    print(f"RESULT {'ALL PASS' if all(results) else 'FAILURES'} {sum(results)}/{len(results)}")
    return 0 if all(results) else 1


if __name__ == '__main__':
    sys.exit(main())
