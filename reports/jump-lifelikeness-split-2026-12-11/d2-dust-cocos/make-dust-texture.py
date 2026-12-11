#!/usr/bin/env python3
"""生成尘土柔边圆盘贴图 dust-soft-disc.png（D2，2026-12-11）。

映射依据（见 dust-blender-to-cocos-mapping.md §5）：
- Blender 边缘柔化曲线 ColorRamp_EDGE（Layer Weight Facing → 不透明度）：
  0.00 -> 0.00，0.35 -> 0.55，0.70 -> 0.90，1.00 -> 1.00。
- 广告牌圆盘上归一化半径 t = r / R 处的等效 Facing = sqrt(1 - t^2)
  （正视球体表面点的法线朝向因子），alpha(t) = EDGE(sqrt(1 - t^2))，线性插值。
- RGB 取 Blender Principled Base Color (0.97, 0.96, 0.93) -> (247, 245, 237)。
- 尺寸 256x256，RGBA。系统层的不透明度年龄曲线另外由 ParticleSystem 的
  colorOvertimeModule 控制，不烘进贴图。
"""
import math
from PIL import Image

SIZE = 256
RGB = (247, 245, 237)
EDGE_KEYS = [(0.00, 0.00), (0.35, 0.55), (0.70, 0.90), (1.00, 1.00)]


def edge(facing: float) -> float:
    """EDGE 曲线线性插值。"""
    if facing <= EDGE_KEYS[0][0]:
        return EDGE_KEYS[0][1]
    for (x0, y0), (x1, y1) in zip(EDGE_KEYS, EDGE_KEYS[1:]):
        if facing <= x1:
            return y0 + (y1 - y0) * (facing - x0) / (x1 - x0)
    return EDGE_KEYS[-1][1]


def alpha_at(t: float) -> float:
    """t = 归一化半径 0..1。t >= 1 时 alpha = 0。"""
    if t >= 1.0:
        return 0.0
    return edge(math.sqrt(1.0 - t * t))


img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
px = img.load()
cx = cy = (SIZE - 1) / 2.0
for y in range(SIZE):
    for x in range(SIZE):
        dx = (x - cx) / cx
        dy = (y - cy) / cy
        t = math.hypot(dx, dy)
        a = int(round(alpha_at(t) * 255))
        px[x, y] = (RGB[0], RGB[1], RGB[2], a)

img.save("dust-soft-disc.png", "PNG")

# 自检：采样几个半径点的 alpha，与手工计算值对照。
checks = [
    (0.00, 1.00),
    (0.30, 0.985),
    (0.65, 0.92),
    (0.80, 0.80),
    (0.90, 0.636),
    (0.95, 0.49),
    (1.00, 0.00),
]
print("radius_frac  expected  actual")
ok = True
for t, expected in checks:
    # 取正 x 轴方向上的像素
    x = int(round(cx + t * cx))
    a = px[min(x, SIZE - 1), int(cy)][3] / 255.0
    flag = "OK" if abs(a - expected) <= 0.02 else "MISMATCH"
    if flag != "OK":
        ok = False
    print(f"{t:11.2f}  {expected:8.3f}  {a:6.3f}  {flag}")
print("ALL OK" if ok else "CHECK FAILED")
