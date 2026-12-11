#!/usr/bin/env python3
"""Mushroom v2 (LINE A) — build ONLY mushroom-v2 from the copied decor
builder. Geometry identical to v1; only the cap material changes from
red (215,60,50) to orange-brown (180,120,60).

Usage: blender -b --python build_mushroom_v2.py -- --out-dir <dir>
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_decor import (CAP_ORANGE_BROWN, CREAM, build_one,
                         mushroom_meshes, pbr)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-dir", required=True)
    args = ap.parse_args(argv)
    auth_m = ("fig.1/5 shape (red-cap white-dot mushroom in the samples); "
              "LINE A v2 recolours the cap orange-brown per the user rule "
              "'red only for springs and the finish flag' — geometry, stem "
              "and dots unchanged.")
    cap, stem_m = mushroom_meshes("mushroom-v2")
    build_one(args.out_dir, "mushroom-v2",
              "Orange-brown-cap mushroom (N11 v2)", auth_m,
              [(cap, pbr("MushroomOrangeBrown", CAP_ORANGE_BROWN, rough=0.6),
                "Cap"),
               (stem_m, pbr("MushroomCream", CREAM), "StemDots")],
              {"height": "~25"}, dc_est=2)


if __name__ == "__main__":
    main()
