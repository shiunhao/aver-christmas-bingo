# -*- coding: utf-8 -*-
"""
1. 根據原廠 AVer 標誌計算「貼身單一封閉流線外框環繞路徑」(Single Smooth Halo Contour)，供從頭跑到尾無鋸齒動畫使用
2. 製作第五位女主管 (exec_05) 髮絲級無白邊「頭頂與雙肩立體衝破紅色塊頂線」破格圖層 (exec_05_popout.png)
"""

import os
import json
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

WORKSPACE_DIR = r"c:\Users\v002651\Desktop\福委\聖誕活動\賓果遊戲"
ASSET_DIR = os.path.join(WORKSPACE_DIR, "public", "assets", "opening")
ARTIFACT_DIR = r"C:\Users\v002651\.gemini\antigravity\brain\12cd52cf-4c88-4384-800c-8b24f64a5083"
SCRATCH_DIR = os.path.join(ARTIFACT_DIR, "scratch")

# ---------------------------------------------------------
# 第一部分：計算緊貼並完整包覆原廠 AVer 標誌外圍的平滑環繞線路徑
# ---------------------------------------------------------
pure_logo = Image.open(os.path.join(ASSET_DIR, "aver_pure_standard_logo.png")).convert("RGBA")
# 建立 900 x 420 標準向量工作畫布，將標誌縮放為寬 620px 置中
CW, CH = 900, 420
lw = 620
lh = int(pure_logo.height * (lw / pure_logo.width))
logo_rs = pure_logo.resize((lw, lh), Image.Resampling.LANCZOS)
ox, oy = (CW - lw) // 2, (CH - lh) // 2

alpha_canvas = Image.new("L", (CW, CH), 0)
alpha_canvas.paste(logo_rs.split()[3], (ox, oy))

# 先適度外擴再高斯平滑，使 A-V-e-r 四字外圍自然連通為一條流暢的貼身流線外環！
dilated = alpha_canvas.filter(ImageFilter.MaxFilter(35)).filter(ImageFilter.GaussianBlur(18))
mask_np = (np.array(dilated) > 42).astype(np.uint8)

# 使用 Moore-Neighborhood 順時針邊界追蹤提取單一連續有序外輪廓點集
def trace_clockwise_boundary(bin_img):
    h, w = bin_img.shape
    # 從左側中間開始向右找第一個前景像素（即 A 左下斜邊最左外緣起點！）
    start = None
    for x in range(w):
        ys = np.where(bin_img[:, x] > 0)[0]
        if len(ys) > 0:
            start = (x, int(ys[-1]))
            break
    if start is None:
        raise RuntimeError("找不到輪廓起點")

    # 8 鄰域順時針方向偏移 (dx, dy): 西, 西北, 北, 東北, 東, 東南, 南, 西南
    dirs = [(-1, 0), (-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1)]
    pts = [start]
    curr = start
    backtrack_idx = 0  # 從西側進入

    for _ in range(w * h):
        found = False
        for step in range(1, 9):
            idx = (backtrack_idx + step) % 8
            nx, ny = curr[0] + dirs[idx][0], curr[1] + dirs[idx][1]
            if 0 <= nx < w and 0 <= ny < h and bin_img[ny, nx] > 0:
                nxt = (nx, ny)
                # 下一步的回溯方向為當前移動方向的反方向前一格
                backtrack_idx = (idx + 4) % 8
                curr = nxt
                found = True
                break
        if not found or (curr == start and len(pts) > 50):
            break
        pts.append(curr)
    return pts

raw_pts = trace_clockwise_boundary(mask_np)
print("原始輪廓點數:", len(raw_pts))

# 等間距取樣並以週期性高斯平滑消除所有像素階梯，產生極致絲滑的曲線頂點！
pts_arr = np.array(raw_pts, dtype=np.float64)
# 每隔數點取樣至約 240 點再做環狀卷積平滑
step_idx = np.linspace(0, len(pts_arr) - 1, 240, endpoint=False).astype(int)
sub_pts = pts_arr[step_idx]

def smooth_closed_curve(pts, radius=7):
    n = len(pts)
    k = np.exp(-0.5 * (np.arange(-radius, radius + 1) / (radius * 0.45)) ** 2)
    k /= np.sum(k)
    pad_pts = np.vstack([pts[-radius:], pts, pts[:radius]])
    sx = np.convolve(pad_pts[:, 0], k, mode="valid")
    sy = np.convolve(pad_pts[:, 1], k, mode="valid")
    return np.column_stack([sx, sy])

smooth_pts = smooth_closed_curve(sub_pts, radius=8)
# 閉合回起點，確保從頭一筆畫跑到尾無縫銜接！
smooth_pts = np.vstack([smooth_pts, smooth_pts[0:1]])

# 轉為平滑 SVG 路徑字串（精確至小數點後 2 位）
svg_d_parts = [f"M {smooth_pts[0,0]:.2f} {smooth_pts[0,1]:.2f}"]
for p in smooth_pts[1:]:
    svg_d_parts.append(f"L {p[0]:.2f} {p[1]:.2f}")
svg_d_parts.append("Z")
svg_halo_d = " ".join(svg_d_parts)

halo_json = {
    "viewBox": [0, 0, CW, CH],
    "logoBox": [ox, oy, lw, lh],
    "svgPath": svg_halo_d,
    "points": [[round(float(p[0]), 2), round(float(p[1]), 2)] for p in smooth_pts],
}
halo_json_path = os.path.join(ASSET_DIR, "aver_halo_contour.json")
with open(halo_json_path, "w", encoding="utf-8") as f:
    json.dump(halo_json, f, ensure_ascii=False)
print("已儲存原廠標誌貼身環繞路徑:", halo_json_path)

# ---------------------------------------------------------
# 第二部分：製作第五位女主管 (exec_05.jpg, 1120x1320) 頭頂與捲髮立體衝破邊界圖層
# ---------------------------------------------------------
im05 = Image.open(os.path.join(ASSET_DIR, "exec_05.jpg")).convert("RGB")
pw, ph = im05.size  # 1120 x 1320
im05_np = np.array(im05, dtype=np.float32)
R, G, B = im05_np[:, :, 0], im05_np[:, :, 1], im05_np[:, :, 2]
lum = 0.299 * R + 0.587 * G + 0.114 * B
sat = np.maximum(np.maximum(R, G), B) - np.minimum(np.minimum(R, G), B)

# 在 y < 445 (頭頂與雙肩上方) 區域：
# 女主管頭髮位於 x: 310..810 且為深色 (lum < 125)，臉頸膚色位於 x: 400..720 且具明顯暖色飽和度 (sat > 20)
# 牆壁與後方畫框淺白邊在 x: 315..805 皆為低飽和亮灰白 (lum > 155, sat < 15)
cut_y = 445
fg_mask = np.ones((ph, pw), dtype=np.uint8) * 255
top_fg = np.zeros((cut_y, pw), dtype=np.uint8)

in_head_x = (np.arange(pw)[None, :] >= 318) & (np.arange(pw)[None, :] <= 802)
# 排除左側牆上黑畫框內部塊 (x < 355 且 y > 260 處可能有畫框邊角)
not_wall_art = ~((np.arange(pw)[None, :] < 355) & (np.arange(cut_y)[:, None] < 360) & (lum[:cut_y, :] > 95))

is_hair_or_suit = (lum[:cut_y, :] < 118) & in_head_x & not_wall_art
is_face_skin = (sat[:cut_y, :] > 20) & (lum[:cut_y, :] < 232) & (np.arange(pw)[None, :] >= 380) & (np.arange(pw)[None, :] <= 740)
top_fg[is_hair_or_suit | is_face_skin] = 255

# 形態學閉運算填補髮絲內部小孔，再微內縮 1px 消除淺色牆邊，最後高斯柔化邊緣！
top_pil = Image.fromarray(top_fg)
top_pil = top_pil.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(3))
top_pil = top_pil.filter(ImageFilter.GaussianBlur(1.8))

fg_mask[:cut_y, :] = np.array(top_pil)
fg_mask[cut_y:, :] = 255

p05_rgba = im05.convert("RGBA")
p05_rgba.putalpha(Image.fromarray(fg_mask))
out_pop05 = os.path.join(ASSET_DIR, "exec_05_popout.png")
p05_rgba.save(out_pop05)
print("已輸出第五位女主管立體破格圖層:", out_pop05, p05_rgba.size)

# ---------------------------------------------------------
# 產出視覺品質檢視圖（左：4x抗鋸齒標誌貼身環繞跑線 72% 進度；右：exec_05 頭頂衝破大紅塊檢視）
# ---------------------------------------------------------
qa = Image.new("RGB", (1800, 720), (244, 243, 239))
# 左側預覽標誌環繞線 (4x 抗鋸齒繪製)
ss = 4
halo_im = Image.new("RGBA", (CW * ss, CH * ss), (255, 255, 255, 255))
hd = ImageDraw.Draw(halo_im)
# 畫到底層淡灰全軌跡
full_poly = [(p[0] * ss, p[1] * ss) for p in smooth_pts]
hd.line(full_poly, fill=(29, 32, 136, 32), width=2 * ss)
# 畫出從頭跑到 76% 位置的紅色平滑環繞線與單一領跑點
end_i = int(len(full_poly) * 0.76)
hd.line(full_poly[:end_i], fill=(230, 0, 18, 255), width=3 * ss, joint="curve")
hx, hy = full_poly[end_i - 1]
hd.ellipse([hx - 6 * ss, hy - 6 * ss, hx + 6 * ss, hy + 6 * ss], fill=(29, 32, 136, 255))
halo_sm = halo_im.resize((CW, CH), Image.Resampling.LANCZOS).convert("RGBA")
halo_sm.alpha_composite(logo_rs, (ox, oy))
qa.paste(halo_sm.convert("RGB"), (30, 150))

# 右側預覽 exec_05 壓在 #E60012 紅色橫帶上確認髮絲零白邊！
qd = ImageDraw.Draw(qa)
qd.rectangle([940, 220, 1780, 480], fill=(230, 0, 18))
p05_prev = p05_rgba.resize((460, int(1320 * 460 / 1120)), Image.Resampling.LANCZOS)
qa_rgba = qa.convert("RGBA")
qa_rgba.alpha_composite(p05_prev, (1120, 35))
qa_out = os.path.join(SCRATCH_DIR, "qa_halo_and_pop05.jpg")
qa_rgba.convert("RGB").save(qa_out, quality=93)
print("檢視圖已輸出:", qa_out)
