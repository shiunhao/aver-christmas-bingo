# -*- coding: utf-8 -*-
"""
從原廠 1_AVer Standard Logo.ai 真實向量路徑 (pA, pV, pE, pR)
計算 5x 超解析度精準 Miter 斜接外擴單一封閉外框路徑，
完整涵蓋 A-V-e-r 四字（100% 還原分鏡圖片 1 的銳利幾何外框），
並強制起點鎖定在字母 A 最左下角尖端、順時針一筆畫從頭描邊到尾！
"""

import os
import re
import math
import json
import numpy as np
from PIL import Image, ImageDraw

ARTIFACT_DIR = r"C:\Users\v002651\.gemini\antigravity\brain\12cd52cf-4c88-4384-800c-8b24f64a5083"
SCRATCH_DIR = os.path.join(ARTIFACT_DIR, "scratch")
os.makedirs(SCRATCH_DIR, exist_ok=True)

pA = 'M 163.341 -331.537 L 160.335 -366.992 L 160.087 -366.992 L 143.337 -331.537 Z M 196.104 -294.924 L 166.600 -294.924 L 165.256 -310.870 L 133.517 -310.870 L 125.941 -294.924 L 93.509 -294.924 L 148.533 -392.316 L 180.627 -392.316 Z'
pR = 'M 395.256 -372.906 C 391.132 -372.906 387.342 -371.758 383.887 -369.454 C 380.444 -367.160 376.436 -362.626 371.895 -355.869 L 371.605 -356.148 L 374.975 -371.174 L 347.598 -371.174 L 344.849 -358.231 C 349.780 -350.966 352.679 -342.196 352.679 -332.742 C 352.679 -316.950 344.621 -303.053 332.379 -294.914 L 360.677 -294.914 L 366.722 -323.448 C 368.629 -332.306 371.343 -338.763 374.843 -342.799 C 378.336 -346.806 382.896 -348.817 388.507 -348.817 C 390.263 -348.817 392.291 -348.567 394.536 -348.029 L 405.320 -370.602 C 401.721 -372.138 398.365 -372.906 395.256 -372.906'
pV = 'M 261.850 -332.742 C 261.850 -352.757 274.789 -369.737 292.747 -375.786 L 302.036 -392.316 L 269.417 -392.316 L 234.941 -322.952 L 234.683 -322.952 L 225.981 -392.316 L 196.075 -392.316 L 214.811 -294.924 L 247.372 -294.924 L 262.969 -322.727 C 262.250 -325.956 261.850 -329.300 261.850 -332.742'
pE = 'M 278.831 -334.398 C 278.798 -334.349 278.763 -334.300 278.733 -334.262 L 278.727 -334.229 C 278.704 -334.629 278.727 -335.010 278.733 -335.397 C 278.704 -347.098 287.817 -357.582 300.558 -359.710 C 301.150 -359.809 301.733 -359.883 302.325 -359.944 C 302.900 -359.982 303.464 -360.020 304.035 -360.020 C 309.660 -360.069 314.482 -358.085 317.960 -354.711 C 320.047 -352.921 321.541 -350.412 322.037 -347.465 C 323.138 -340.872 319.131 -335.864 312.625 -334.776 C 310.203 -334.355 306.352 -335.427 304.094 -337.314 C 303.891 -337.468 303.510 -337.782 303.510 -337.782 C 303.144 -338.169 302.771 -338.511 302.374 -338.820 C 299.280 -342.303 294.546 -344.139 289.633 -343.324 C 284.519 -342.469 280.518 -338.926 278.831 -334.398 M 341.683 -318.107 C 336.408 -309.949 327.173 -304.143 316.272 -303.199 C 302.374 -302.002 289.819 -309.025 284.131 -319.928 C 283.460 -321.053 282.925 -322.222 282.699 -323.545 C 282.638 -323.885 282.575 -324.216 282.548 -324.567 L 282.548 -324.604 C 282.548 -324.654 282.537 -324.683 282.524 -324.712 C 282.061 -330.195 286.116 -335.010 291.591 -335.495 C 295.266 -335.796 298.650 -334.058 300.617 -331.213 C 300.692 -331.090 300.772 -330.973 300.856 -330.857 C 300.894 -330.768 300.955 -330.691 301.000 -330.614 L 301.000 -330.623 C 305.390 -324.226 313.010 -320.288 321.311 -321.018 C 333.559 -322.065 342.635 -332.861 341.577 -345.115 C 341.427 -346.865 341.072 -348.547 340.542 -350.141 C 340.542 -350.167 340.516 -350.199 340.516 -350.229 C 340.425 -350.469 340.347 -350.694 340.260 -350.939 C 340.151 -351.239 340.035 -351.541 339.934 -351.832 C 339.900 -351.853 339.900 -351.882 339.900 -351.908 C 339.524 -352.795 339.102 -353.660 338.599 -354.497 C 337.959 -355.597 337.200 -356.648 336.381 -357.608 L 336.381 -357.619 C 328.668 -366.732 316.795 -372.109 303.978 -371.002 C 283.015 -369.190 267.474 -350.714 269.280 -329.747 C 271.100 -308.849 289.446 -293.350 310.318 -295.042 C 324.821 -296.307 336.660 -305.710 341.865 -318.388 C 341.805 -318.291 341.749 -318.196 341.683 -318.107'

def parse_svg_subpaths(d, curve_steps=48):
    tokens = re.findall(r'[MLCZ]|-?\d+(?:\.\d+)?', d)
    subpaths, cur, i, cmd, pos = [], [], 0, None, (0.0, 0.0)
    while i < len(tokens):
        tk = tokens[i]
        if tk in ('M', 'L', 'C', 'Z'):
            cmd = tk
            i += 1
            if cmd == 'Z' and cur:
                subpaths.append(cur)
                cur = []
            continue
        if cmd == 'M':
            if cur:
                subpaths.append(cur)
                cur = []
            pos = (float(tokens[i]), float(tokens[i+1]))
            cur.append(pos)
            i += 2
            cmd = 'L'
        elif cmd == 'L':
            pos = (float(tokens[i]), float(tokens[i+1]))
            cur.append(pos)
            i += 2
        elif cmd == 'C':
            x1, y1 = float(tokens[i]), float(tokens[i+1])
            x2, y2 = float(tokens[i+2]), float(tokens[i+3])
            x3, y3 = float(tokens[i+4]), float(tokens[i+5])
            x0, y0 = pos
            for s in range(1, curve_steps + 1):
                t = s / curve_steps
                mt = 1.0 - t
                cur.append((
                    mt**3*x0 + 3*mt**2*t*x1 + 3*mt*t**2*x2 + t**3*x3,
                    mt**3*y0 + 3*mt**2*t*y1 + 3*mt*t**2*y2 + t**3*y3
                ))
            pos = (x3, y3)
            i += 6
    if cur:
        subpaths.append(cur)
    return subpaths

def signed_area(poly):
    return 0.5 * sum(poly[i][0]*poly[(i+1)%len(poly)][1] - poly[(i+1)%len(poly)][0]*poly[i][1] for i in range(len(poly)))

def clean_poly(poly, eps=1e-3):
    out = []
    for p in poly:
        if not out or math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) > eps:
            out.append(p)
    if len(out) > 1 and math.hypot(out[0][0] - out[-1][0], out[0][1] - out[-1][1]) <= eps:
        out.pop()
    return out

def offset_polygon_miter(poly, dist, miter_limit=6.0):
    pts = clean_poly(poly)
    if signed_area(pts) < 0:
        pts = list(reversed(pts))
    n = len(pts)
    out = []
    for i in range(n):
        p_prev, p_curr, p_next = pts[(i - 1) % n], pts[i], pts[(i + 1) % n]
        v1x, v1y = p_curr[0] - p_prev[0], p_curr[1] - p_prev[1]
        v2x, v2y = p_next[0] - p_curr[0], p_next[1] - p_curr[1]
        l1, l2 = math.hypot(v1x, v1y), math.hypot(v2x, v2y)
        if l1 < 1e-6 or l2 < 1e-6:
            continue
        n1x, n1y = v1y / l1, -v1x / l1
        n2x, n2y = v2y / l2, -v2x / l2
        bx, by = n1x + n2x, n1y + n2y
        blen = math.hypot(bx, by)
        if blen < 1e-6:
            out.append((p_curr[0] + n1x * dist, p_curr[1] + n1y * dist))
            continue
        bx, by = bx / blen, by / blen
        cos_half = bx * n1x + by * n1y
        if cos_half < 1e-4 or (1.0 / cos_half) > miter_limit:
            out.append((p_curr[0] + n1x * dist, p_curr[1] + n1y * dist))
            out.append((p_curr[0] + n2x * dist, p_curr[1] + n2y * dist))
        else:
            mlen = dist / cos_half
            out.append((p_curr[0] + bx * mlen, p_curr[1] + by * mlen))
    return out

VX, VY, VW, VH = 74.0, -412.0, 352.0, 138.0
SCALE = 5.0
W, H = int(VW * SCALE), int(VH * SCALE)

def to_px(pt):
    return ((pt[0] - VX) * SCALE, (pt[1] - VY) * SCALE)

def to_svg(px, py):
    return (px / SCALE + VX, py / SCALE + VY)

# 緊貼字母 6.2 單位的精準銳利 Miter 外擴，完整串接 A-V-e-r 四字！
OFFSET = 6.2
canvas = Image.new("L", (W, H), 0)
draw = ImageDraw.Draw(canvas)

outer_polys = [
    parse_svg_subpaths(pA)[1],
    parse_svg_subpaths(pV)[0],
    parse_svg_subpaths(pE, curve_steps=60)[1],
    parse_svg_subpaths(pR, curve_steps=60)[0],
]

for poly in outer_polys:
    off_poly = offset_polygon_miter(poly, OFFSET, miter_limit=6.0)
    draw.polygon([to_px(p) for p in off_poly], fill=255)
    pts_c = clean_poly(poly)
    for i in range(len(pts_c)):
        p1, p2 = pts_c[i], pts_c[(i + 1) % len(pts_c)]
        dx, dy = p2[0] - p1[0], p2[1] - p1[1]
        ll = math.hypot(dx, dy)
        if ll < 1e-6:
            continue
        nx, ny = dy / ll * OFFSET, -dx / ll * OFFSET
        draw.polygon([to_px(q) for q in [
            (p1[0]-nx, p1[1]-ny), (p2[0]-nx, p2[1]-ny),
            (p2[0]+nx, p2[1]+ny), (p1[0]+nx, p1[1]+ny)
        ]], fill=255)

# 精準連通 A-V 之間僅差約 2.8 單位的極窄中段（保留上方圖片 1 同款銳利深 V 凹折，並自然連接底部！）
draw.polygon([to_px(p) for p in [(184, -366), (206, -366), (212, -296), (192, -296)]], fill=255)
# 確保 A 下方兩腳直接平滑成一直線底邊，不要鑽進去打結
draw.polygon([to_px(p) for p in [(118, -315), (172, -315), (172, -288.8), (118, -288.8)]], fill=255)
# 確保 V-e-r 交界中段無內部空隙
draw.polygon([to_px(p) for p in [(254, -352), (282, -352), (282, -318), (254, -318)]], fill=255)
draw.polygon([to_px(p) for p in [(336, -354), (358, -354), (358, -312), (336, -312)]], fill=255)

mask = (np.array(canvas) > 127).astype(np.uint8)

# 填補所有內部孤立背景洞，只保留外圍連通背景
bg = np.zeros_like(mask, dtype=bool)
stack = [(0, 0), (0, W - 1), (H - 1, 0), (H - 1, W - 1)]
for sy, sx in stack:
    if mask[sy, sx] == 0:
        bg[sy, sx] = True
while stack:
    cy, cx = stack.pop()
    for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        ny, nx = cy + dy, cx + dx
        if 0 <= ny < H and 0 <= nx < W and mask[ny, nx] == 0 and not bg[ny, nx]:
            bg[ny, nx] = True
            stack.append((ny, nx))
solid = (~bg).astype(np.uint8)

def trace_clockwise(bin_img):
    h, w = bin_img.shape
    start = None
    for x in range(w):
        ys = np.where(bin_img[:, x] > 0)[0]
        if len(ys) > 0:
            start = (x, int(ys[-1]))
            break
    dirs = [(-1, 0), (-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1)]
    pts, curr, bt = [start], start, 0
    for _ in range(w * h):
        found = False
        for step in range(1, 9):
            idx = (bt + step) % 8
            nx, ny = curr[0] + dirs[idx][0], curr[1] + dirs[idx][1]
            if 0 <= nx < w and 0 <= ny < h and bin_img[ny, nx] > 0:
                bt = (idx + 4) % 8
                curr = (nx, ny)
                found = True
                break
        if not found or (curr == start and len(pts) > 50):
            break
        pts.append(curr)
    return pts

raw_px = trace_clockwise(solid)
svg_pts_raw = [to_svg(x, y) for x, y in raw_px]

# 鎖定起點在字母 A 最左下角尖端（x 最小、y 最大），確保從最左端起點出發！
start_idx = max(range(len(svg_pts_raw)), key=lambda i: svg_pts_raw[i][1] - 1.4 * svg_pts_raw[i][0])
svg_pts_rot = svg_pts_raw[start_idx:] + svg_pts_raw[:start_idx]

# 強制順時針（A 左下 -> 沿 A 左斜邊往上 -> A 頂 -> V 頂 -> e 上弧 -> r -> 底邊往左回到 A 左下）
if signed_area(svg_pts_rot) < 0:
    svg_pts_rot = [svg_pts_rot[0]] + list(reversed(svg_pts_rot[1:]))

def rdp(points, eps):
    if len(points) < 3:
        return points
    x1, y1 = points[0]
    x2, y2 = points[-1]
    dx, dy = x2 - x1, y2 - y1
    norm = math.hypot(dx, dy)
    max_d, max_i = -1.0, 0
    for i in range(1, len(points) - 1):
        px, py = points[i]
        d = math.hypot(px - x1, py - y1) if norm < 1e-9 else abs(dy * px - dx * py + x2 * y1 - y2 * x1) / norm
        if d > max_d:
            max_d, max_i = d, i
    if max_d > eps:
        return rdp(points[:max_i + 1], eps)[:-1] + rdp(points[max_i:], eps)
    return [points[0], points[-1]]

far_idx = max(range(len(svg_pts_rot)), key=lambda i: svg_pts_rot[i][0])
upper_rdp = rdp(svg_pts_rot[:far_idx + 1], 0.25)
lower_rdp = rdp(svg_pts_rot[far_idx:] + [svg_pts_rot[0]], 0.25)
final_pts = upper_rdp[:-1] + lower_rdp[:-1]

print("涵蓋 A-V-e-r 全字幾何頂點數:", len(final_pts))
print("起點 (A 最左下角):", final_pts[0], "下一點:", final_pts[1], "最右點:", max(final_pts, key=lambda p: p[0]))

d_parts = [f"M {final_pts[0][0]:.2f} {final_pts[0][1]:.2f}"]
for p in final_pts[1:]:
    d_parts.append(f"L {p[0]:.2f} {p[1]:.2f}")
d_parts.append("Z")
outline_d = " ".join(d_parts)

out_json = os.path.join(SCRATCH_DIR, "aver_sharp_outline_path.json")
with open(out_json, "w", encoding="utf-8") as f:
    json.dump({"d": outline_d, "numPoints": len(final_pts)}, f, ensure_ascii=False)

# 繪製 2x2 進度驗證圖 (12%, 38%, 68%, 96%)
closed_pts = final_pts + [final_pts[0]]
seg_lens = [math.hypot(closed_pts[i+1][0] - closed_pts[i][0], closed_pts[i+1][1] - closed_pts[i][1]) for i in range(len(final_pts))]
total_len = sum(seg_lens)

def sample_range(start_l, end_l):
    pts = []
    acc = 0.0
    for i, sl in enumerate(seg_lens):
        if acc + sl >= start_l and acc <= end_l:
            t0 = max(0.0, (start_l - acc) / max(1e-6, sl))
            t1 = min(1.0, (end_l - acc) / max(1e-6, sl))
            p0 = (closed_pts[i][0] + (closed_pts[i+1][0] - closed_pts[i][0]) * t0,
                  closed_pts[i][1] + (closed_pts[i+1][1] - closed_pts[i][1]) * t0)
            p1 = (closed_pts[i][0] + (closed_pts[i+1][0] - closed_pts[i][0]) * t1,
                  closed_pts[i][1] + (closed_pts[i+1][1] - closed_pts[i][1]) * t1)
            if not pts:
                pts.append(p0)
            pts.append(p1)
        acc += sl
    return pts

grid = Image.new("RGB", (1408, 552), (244, 243, 239))
for idx, pr in enumerate([0.12, 0.38, 0.68, 0.96]):
    tile = Image.new("RGB", (704, 276), (255, 255, 255))
    td = ImageDraw.Draw(tile)
    sc = 2.0
    mpt = lambda p: ((p[0] - VX) * sc, (p[1] - VY) * sc)
    a_subs = parse_svg_subpaths(pA)
    td.polygon([mpt(p) for p in a_subs[1]], fill=(29, 32, 136))
    td.polygon([mpt(p) for p in a_subs[0]], fill=(255, 255, 255))
    td.polygon([mpt(p) for p in parse_svg_subpaths(pV)[0]], fill=(29, 32, 136))
    e_subs = parse_svg_subpaths(pE, 50)
    td.polygon([mpt(p) for p in e_subs[1]], fill=(230, 0, 18))
    td.polygon([mpt(p) for p in e_subs[0]], fill=(255, 255, 255))
    td.polygon([mpt(p) for p in parse_svg_subpaths(pR, 50)[0]], fill=(29, 32, 136))

    cur_len = pr * total_len
    trail = sample_range(0.0, cur_len)
    if len(trail) >= 2:
        td.line([mpt(p) for p in trail], fill=(120, 124, 150), width=4)
    head = sample_range(max(0.0, cur_len - total_len * 0.16), cur_len)
    if len(head) >= 2:
        td.line([mpt(p) for p in head], fill=(230, 0, 18), width=5)
    grid.paste(tile, ((idx % 2) * 704, (idx // 2) * 276))

prev_path = os.path.join(SCRATCH_DIR, "verify_sharp_trace_4steps.png")
grid.save(prev_path)
print("四階段描邊驗證圖:", prev_path)
