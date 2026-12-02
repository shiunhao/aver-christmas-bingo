# -*- coding: utf-8 -*-
"""
使用全新棚拍級「手持小尺寸純白空白賀卡」超清人像底圖，
精確定位每張純白小卡片之四邊座標，將最新印刷定稿真實聖誕卡片 (card_v13_p1.png) 1:1 融合原始棚拍光影與壓卡手指，
並同步產出乾淨無白邊之雙幕立體破格透明圖層 (exec_03_popout.png & exec_05_popout.png)！
"""

import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

WORKSPACE_DIR = r"c:\Users\v002651\Desktop\福委\聖誕活動\賓果遊戲"
OUT_ASSET_DIR = os.path.join(WORKSPACE_DIR, "public", "assets", "opening")
os.makedirs(OUT_ASSET_DIR, exist_ok=True)

ARTIFACT_DIR = r"C:\Users\v002651\.gemini\antigravity\brain\12cd52cf-4c88-4384-800c-8b24f64a5083"
SCRATCH_DIR = os.path.join(ARTIFACT_DIR, "scratch")

card_full = Image.open(os.path.join(SCRATCH_DIR, "card_v13_p1.png")).convert("RGB")
card_upper_base = card_full.crop((0, 0, card_full.width, 1660))
FONT_HAND = r"C:\Windows\Fonts\kaiu.ttf"

def make_signed_card(line1, line2, sig):
    im = card_upper_base.copy()
    d = ImageDraw.Draw(im)
    f_body = ImageFont.truetype(FONT_HAND, 62)
    f_sig = ImageFont.truetype(FONT_HAND, 56)
    ink = (34, 38, 50)

    def wrap_zh(text, max_chars=8):
        lines, buf = [], ""
        for ch in text:
            buf += ch
            if len(buf) >= max_chars or ch in ("。", "、", "！", "，"):
                lines.append(buf)
                buf = ""
        if buf:
            lines.append(buf)
        return lines

    all_lines = wrap_zh(line1, 8) + wrap_zh(line2, 8)
    y = 780
    for ln in all_lines:
        bbox = d.textbbox((0, 0), ln, font=f_body)
        tw = bbox[2] - bbox[0]
        d.text(((im.width - tw) // 2, y), ln, font=f_body, fill=ink)
        y += 92

    sb = d.textbbox((0, 0), sig, font=f_sig)
    sw = sb[2] - sb[0]
    d.text((835 - sw, max(y + 28, 1265)), sig, font=f_sig, fill=ink)
    return im

def load_cover(path, tw=1120, th=1320, pos_y=0.20):
    im = Image.open(path).convert("RGB")
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(round(im.width * scale)), int(round(im.height * scale))
    rs = im.resize((nw, nh), Image.Resampling.LANCZOS)
    ox = (nw - tw) // 2
    oy = int(round((nh - th) * pos_y))
    out = rs.crop((ox, oy, ox + tw, oy + th))
    return out

def detect_white_card_box(im, search_box):
    """
    利用邊緣梯度在預期胸前區域內精確鎖定純白空白小賀卡的 (x0, y0, x1, y1) 像素座標
    """
    sx0, sy0, sx1, sy1 = search_box
    arr = np.array(im, dtype=np.float32)
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]

    # 先在中央核心水平帶 (卡片上半段無手指遮擋區) 找最強左右垂直邊緣
    mid_y0 = sy0 + int((sy1 - sy0) * 0.22)
    mid_y1 = sy0 + int((sy1 - sy0) * 0.62)
    gx = lum[mid_y0:mid_y1, sx0 + 1:sx1] - lum[mid_y0:mid_y1, sx0:sx1 - 1]
    mean_gx = np.mean(gx, axis=0)

    cx_rel = (sx1 - sx0) // 2
    # 左邊界：由暗/色塊進入亮白卡 (正梯度最大) 或顯著邊緣
    left_zone = np.abs(mean_gx[:cx_rel - 40])
    # 針對米白西裝 (主管02)，卡片左緣與西裝之間有清晰暗線或亮度躍遷，用逐列邊緣一致性加強
    edge_strength_x = np.mean(np.abs(gx), axis=0)
    # 同時要求卡片內部亮度高且色度極低
    sat = np.max(arr[mid_y0:mid_y1, sx0:sx1], axis=2) - np.min(arr[mid_y0:mid_y1, sx0:sx1], axis=2)
    white_score = (np.mean(lum[mid_y0:mid_y1, sx0:sx1], axis=0) > 205) & (np.mean(sat, axis=0) < 18)

    # 找最長連續純白區段，或梯度峰值
    best_x0, best_x1 = None, None
    # 用梯度找左右邊界（限制卡片寬度在 155 ~ 255 px 之間）
    l_search = edge_strength_x[:cx_rel - 50]
    r_search = edge_strength_x[cx_rel + 50:]
    lx = int(np.argmax(l_search)) + sx0 + 1
    rx = int(np.argmax(r_search)) + sx0 + cx_rel + 50

    # 在 [lx+20, rx-20] 水平範圍內找上下水平邊界！
    ix0, ix1 = lx + 24, rx - 24
    gy = lum[sy0 + 1:sy1, ix0:ix1] - lum[sy0:sy1 - 1, ix0:ix1]
    mean_gy = np.mean(gy, axis=1)
    edge_strength_y = np.mean(np.abs(gy), axis=1)

    cy_rel = (sy1 - sy0) // 2
    # 頂邊：在上半區找最強水平邊緣（即使上方是白襯衫，卡片頂邊也有清晰陰影/裁切邊線！）
    ty = int(np.argmax(edge_strength_y[:cy_rel - 60])) + sy0 + 1
    # 底邊：在下半區找由亮白卡轉暗（負梯度最明顯）的位置
    by = int(np.argmin(mean_gy[cy_rel + 60:])) + sy0 + cy_rel + 60

    return (lx, ty, rx, by)

def composite_real_card_onto_blank(base_im, card_im, box):
    x0, y0, x1, y1 = box
    # 微外擴 1px 蓋住純白卡最外圈白邊
    x0 = max(0, x0 - 1)
    y0 = max(0, y0 - 1)
    x1 = min(base_im.width, x1 + 1)
    y1 = min(base_im.height, y1 + 1)
    cw, ch = x1 - x0, y1 - y0

    base_np = np.array(base_im, dtype=np.float32)
    patch = base_np[y0:y1, x0:x1]

    # 1. 精確提取壓在純白卡片左下角與右下角的真實手指遮罩！
    # 因為卡片本身是極低飽和度的純白紙張 (R≈G≈B>200)，而手指膚色具有明顯暖色度 (R > B + 16, Cr >= 133)！
    R, G, B = patch[:, :, 0], patch[:, :, 1], patch[:, :, 2]
    Y  = 0.299 * R + 0.587 * G + 0.114 * B
    Cb = 128 - 0.168736 * R - 0.331264 * G + 0.5 * B
    Cr = 128 + 0.5 * R - 0.418688 * G - 0.081312 * B

    is_finger_skin = (
        (Cr >= 132) & (Cb <= 126) &
        (R > B + 14) & (R > G + 5) &
        (Y > 65) & (Y < 242)
    )
    # 僅限卡片下半部 60% 且左右兩側各 38% 區域（手指扶卡區）
    zone = np.zeros((ch, cw), dtype=bool)
    fy0 = int(ch * 0.42)
    fx_w = int(cw * 0.38)
    zone[fy0:, :fx_w] = True
    zone[fy0:, cw - fx_w:] = True
    finger_raw = (is_finger_skin & zone).astype(np.uint8) * 255
    finger_pil = Image.fromarray(finger_raw).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.3))
    finger_alpha = np.array(finger_pil, dtype=np.float32)[:, :, None] / 255.0

    # 2. 提取原純白卡片的真實攝影棚光影場 (Shading Map)，排除手指像素避免膚色拉暗卡片
    paper_lum = Y.copy()
    non_finger = finger_alpha[:, :, 0] < 0.15
    ref_white = np.percentile(paper_lum[non_finger], 85) if np.any(non_finger) else 242.0
    paper_lum_clean = np.where(non_finger, paper_lum, ref_white * 0.96)
    shade_img = Image.fromarray(np.clip(paper_lum_clean, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(8.0))
    shade_map = np.clip(np.array(shade_img, dtype=np.float32) / max(200.0, ref_white), 0.86, 1.03)[:, :, None]

    # 3. 縮放 300 DPI 真實印刷卡片並套用真實棚拍光影
    card_rs = card_im.resize((cw, ch), Image.Resampling.LANCZOS)
    card_rs = card_rs.filter(ImageFilter.UnsharpMask(radius=0.7, percent=80, threshold=2))
    card_np = np.array(card_rs, dtype=np.float32) * shade_map

    # 4. 四邊 1px 微柔化融入原白卡邊緣，再將真實壓卡指尖疊回最上層！
    blended_patch = card_np * (1.0 - finger_alpha) + patch * finger_alpha
    out_np = base_np.copy()
    out_np[y0:y1, x0:x1] = blended_patch
    return Image.fromarray(np.clip(out_np, 0, 255).astype(np.uint8))

SPECS = [
    {
        "id": "01",
        "src": os.path.join(ARTIFACT_DIR, "edited_portrait_blank_card_v2_1795592835254.jpg"),
        "exact_box": (470, 768, 655, 1052),
        "l1": "謝謝大家這一年的用心。",
        "l2": "願新的一年平安順心。",
        "sig": "主管 01",
    },
    {
        "id": "02",
        "src": os.path.join(ARTIFACT_DIR, "edited_portrait_mini_postcard_v3_1795592847975.jpg"),
        "exact_box": "auto_cool_white",
        "l1": "祝大家耶誕快樂。",
        "l2": "願新的一年有更多好消息。",
        "sig": "主管 02",
    },
    {
        "id": "03",
        "src": os.path.join(ARTIFACT_DIR, "portrait_small_blank_card_1795592818421.jpg"),
        "exact_box": (467, 692, 667, 985),
        "l1": "謝謝每一位夥伴的努力。",
        "l2": "祝大家耶誕快樂、新年順心。",
        "sig": "主管 03",
    },
    {
        "id": "04",
        "src": os.path.join(ARTIFACT_DIR, "executive_small_blank_card_1795592826497.jpg"),
        "exact_box": (491, 707, 662, 953),
        "l1": "謝謝你們今年一路相挺。",
        "l2": "願假期有時間好好休息。",
        "sig": "主管 04",
    },
    {
        "id": "05",
        "src": os.path.join(ARTIFACT_DIR, "female_executive_small_white_card_1795592835798.jpg"),
        "exact_box": (476, 757, 655, 1015),
        "l1": "願你和家人平安健康。",
        "l2": "一起度過溫暖的聖誕。",
        "sig": "主管 05",
    },
    {
        "id": "06",
        "src": os.path.join(ARTIFACT_DIR, "exec_portrait_blank_small_card_1795592830788.jpg"),
        "exact_box": (456, 793, 664, 1096),
        "l1": "謝謝大家一路攜手。",
        "l2": "期待明年再一起迎接挑戰。",
        "sig": "主管 06",
    },
]

preview_grid = Image.new("RGB", (1800, 1400), (244, 243, 239))
exec03_rgb = None
exec05_rgb = None

for idx, sp in enumerate(SPECS):
    base = load_cover(sp["src"], tw=1120, th=1320, pos_y=0.20)
    if sp["exact_box"] == "auto_cool_white":
        b_np = np.array(base, dtype=np.float32)
        rb_diff = np.mean(b_np[700:1080, 520:600, 0] - b_np[700:1080, 520:600, 2], axis=1)
        cool_rows = np.where(rb_diff < 2.5)[0] + 700
        box = (464, int(cool_rows[0]), 654, int(cool_rows[-1]))
    else:
        box = sp["exact_box"]
    signed_card = make_signed_card(sp["l1"], sp["l2"], sp["sig"])
    comp = composite_real_card_onto_blank(base, signed_card, box)

    out_path = os.path.join(OUT_ASSET_DIR, f"exec_{sp['id']}.jpg")
    comp.save(out_path, quality=96)
    cw, ch = box[2] - box[0], box[3] - box[1]
    print(f"主管 {sp['id']} 小卡片精準貼合完成 -> 座標={box}, 尺寸={cw}x{ch}px (560x660下為 {cw//2}x{ch//2}px)")

    if sp["id"] == "03":
        exec03_rgb = comp.copy()
    if sp["id"] == "05":
        exec05_rgb = comp.copy()

    thumb = comp.resize((560, 660), Image.Resampling.LANCZOS)
    preview_grid.paste(thumb, ((idx % 3) * 600 + 20, (idx // 3) * 700 + 20))

def make_clean_popout(rgb_im, cut_y, x_min, x_max, lum_th=135):
    pw, ph = rgb_im.size
    arr = np.array(rgb_im, dtype=np.float32)
    R, G, B = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    lum = 0.299 * R + 0.587 * G + 0.114 * B
    sat = np.maximum(np.maximum(R, G), B) - np.minimum(np.minimum(R, G), B)

    x_idx = np.arange(pw)[None, :]
    in_x = (x_idx >= x_min) & (x_idx <= x_max)
    raw_bin = ((lum[:cut_y, :] < lum_th) & in_x) | ((sat[:cut_y, :] > 20) & (lum[:cut_y, :] < 232) & (x_idx >= x_min + 20) & (x_idx <= x_max - 20))

    pil_bin = Image.fromarray((raw_bin * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(3))
    b_np = np.array(pil_bin) > 127
    visited = np.zeros_like(b_np, dtype=bool)
    seed_y, seed_x = 260, pw // 2
    stack = [(seed_y, seed_x)]
    visited[seed_y, seed_x] = True
    while stack:
        cy, cx = stack.pop()
        for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < cut_y and 0 <= nx < pw and b_np[ny, nx] and not visited[ny, nx]:
                visited[ny, nx] = True
                stack.append((ny, nx))

    clean_top = Image.fromarray((visited * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.8))
    full_alpha = np.ones((ph, pw), dtype=np.uint8) * 255
    full_alpha[:cut_y, :] = np.array(clean_top)
    out_rgba = rgb_im.convert("RGBA")
    out_rgba.putalpha(Image.fromarray(full_alpha))
    return out_rgba

pop03 = make_clean_popout(exec03_rgb, cut_y=435, x_min=360, x_max=760, lum_th=145)
pop03.save(os.path.join(OUT_ASSET_DIR, "exec_03_popout.png"))

pop05 = make_clean_popout(exec05_rgb, cut_y=445, x_min=335, x_max=795, lum_th=122)
pop05.save(os.path.join(OUT_ASSET_DIR, "exec_05_popout.png"))
print("已同步更新雙幕立體破格透明圖層 exec_03_popout.png 與 exec_05_popout.png！")

prev_out = os.path.join(SCRATCH_DIR, "verify_final_6_small_cards.jpg")
preview_grid.save(prev_out, quality=94)
print("最終六人小卡片總覽檢視圖:", prev_out)
