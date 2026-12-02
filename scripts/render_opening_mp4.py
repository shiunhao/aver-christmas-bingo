# -*- coding: utf-8 -*-
"""
超高速輸出 2026 AVer 耶誕活動「高階主管祝福開場影片」正式 MP4 檔案 (1920x1080, 30fps, 43.00秒)
同步網頁版全數精修：
1. 全面套用 4 倍超取樣抗鋸齒 (4x Supersampling Anti-Aliasing)，徹底消除斜線與環繞線鋸齒
2. 滿版斜切款照片寬度延伸至 1200px 並與斜切平面、雙斜線共用同一組精確座標，100% 貼合零方形邊
3. 立體去背破格增加為兩幕：主管 03（左側破格）與主管 05（右側破格）
4. 開頭標誌改為「貼合原廠 AVer 標誌外圍的流線型外框環繞線」由單一端點從頭流暢跑到尾
"""

import os
import json
import math
import shutil
import subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont

WORKSPACE_DIR = r"c:\Users\v002651\Desktop\福委\聖誕活動\賓果遊戲"
ASSET_DIR = os.path.join(WORKSPACE_DIR, "public", "assets", "opening")
EXPORT_DIR = os.path.join(WORKSPACE_DIR, "exports")
os.makedirs(EXPORT_DIR, exist_ok=True)

W, H = 1920, 1080
FPS = 30
DURATION = 43.0
TOTAL_FRAMES = int(FPS * DURATION)

FONT_ZH_BOLD = r"C:\Windows\Fonts\msjhbd.ttc"
FONT_EN_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"

def get_font(path, size):
    return ImageFont.truetype(path, size)

def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))

def prog(t, start, dur):
    return clamp((t - start) / dur, 0.0, 1.0)

def ease_out_expo(x):
    return 1.0 if x >= 1.0 else (0.0 if x <= 0.0 else 1.0 - math.pow(2.0, -10.0 * x))

def ease_inout_quart(x):
    if x <= 0.0: return 0.0
    if x >= 1.0: return 1.0
    return 8 * (x ** 4) if x < 0.5 else 1.0 - math.pow(-2.0 * x + 2.0, 4) / 2.0

def ease_out_cubic(x):
    return 1.0 - math.pow(1.0 - clamp(x), 3)

C_BG = (244, 243, 239)
C_BG_WARM = (245, 244, 240)
C_RED = (230, 0, 18)
C_BLUE = (29, 32, 136)
C_NAVY = (20, 24, 64)
C_WHITE = (255, 255, 255)

pure_logo = Image.open(os.path.join(ASSET_DIR, "aver_pure_standard_logo.png")).convert("RGBA")
halo_data = json.load(open(os.path.join(ASSET_DIR, "aver_halo_contour.json"), encoding="utf-8"))
HALO_PTS = halo_data["points"]

def resize_w(im, tw):
    th = int(im.height * (tw / im.width))
    return im.resize((tw, th), Image.Resampling.LANCZOS)

logo_620 = resize_w(pure_logo, 620)
logo_235 = resize_w(pure_logo, 235)
logo_175 = resize_w(pure_logo, 175)
logo_140 = resize_w(pure_logo, 140)
white_logo_src = Image.open(os.path.join(ASSET_DIR, "aver_logo_white_sm.png")).convert("RGBA")
logo_white_82 = resize_w(white_logo_src, 82)

def crop_cover(im, tw, th, pos_x=0.5, pos_y=0.16):
    iw, ih = im.size
    scale = max(tw / iw, th / ih)
    nw, nh = int(iw * scale), int(ih * scale)
    resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
    ox = int((nw - tw) * pos_x)
    oy = int((nh - th) * pos_y)
    return resized.crop((ox, oy, ox + tw, oy + th))

EXEC_DATA = [
    {"id": "01", "name": "主管 01", "note": "現代書櫃辦公室", "l1": "謝謝大家這一年的用心。", "l2": "願新的一年平安順心。", "variant": "fullbleed-right"},
    {"id": "02", "name": "主管 02", "note": "明亮落地窗辦公室", "l1": "祝大家耶誕快樂。", "l2": "願新的一年有更多好消息。", "variant": "pierce-left"},
    {"id": "03", "name": "主管 03", "note": "研發與製造廠房實景", "l1": "謝謝每一位夥伴的努力。", "l2": "祝大家耶誕快樂、新年順心。", "variant": "popout-head-left"},
    {"id": "04", "name": "主管 04", "note": "高階主管室", "l1": "謝謝你們今年一路相挺。", "l2": "願假期有時間好好休息。", "variant": "fullbleed-left"},
    {"id": "05", "name": "主管 05", "note": "簡約藝廊辦公室", "l1": "願你和家人平安健康。", "l2": "一起度過溫暖的聖誕。", "variant": "popout-head-right"},
    {"id": "06", "name": "主管 06", "note": "寬敞明亮辦公室", "l1": "謝謝大家一路攜手。", "l2": "期待明年再一起迎接挑戰。", "variant": "fullbleed-right"},
]

raw_execs = [Image.open(os.path.join(ASSET_DIR, f"exec_{i:02d}.jpg")).convert("RGB") for i in range(1, 7)]
pop03_img = resize_w(Image.open(os.path.join(ASSET_DIR, "exec_03_popout.png")).convert("RGBA"), 710)
pop05_img = resize_w(Image.open(os.path.join(ASSET_DIR, "exec_05_popout.png")).convert("RGBA"), 710)

STRIP_CFGS = [
    (280, 860, 72, 2.52, True),
    (194, 690, 220, 2.72, False),
    (204, 780, 44, 2.92, True),
    (194, 680, 265, 3.12, False),
    (196, 755, 105, 3.32, True),
    (196, 710, 195, 3.52, False),
]
strip_imgs = []
for i, (sw, sh, _, _, _) in enumerate(STRIP_CFGS):
    im_c = crop_cover(raw_execs[i], sw, sh, 0.5, 0.16)
    d = ImageDraw.Draw(im_c)
    tag_bg = C_RED if i == 0 else C_BLUE
    d.rectangle([12, sh - 40, 68, sh - 12], fill=tag_bg)
    d.text((22, sh - 37), f"{i+1:02d}", font=get_font(FONT_EN_BOLD, 16), fill=C_WHITE)
    strip_imgs.append(np.array(im_c, dtype=np.uint8))

# 1200px 寬幅滿版人物快取（完全覆蓋斜切線，絕不露出方形垂直邊！）
full_imgs_right = {i: np.array(crop_cover(raw_execs[i], 1200, 1080, 0.58, 0.14), dtype=np.uint8) for i in (0, 5)}
full_imgs_left = {3: np.array(crop_cover(raw_execs[3], 1200, 1080, 0.42, 0.14), dtype=np.uint8)}
pierce_imgs = {1: np.array(crop_cover(raw_execs[1], 660, 944, 0.5, 0.16), dtype=np.uint8)}

# 預先以 4 倍超取樣建立「平滑無鋸齒」斜切建築面遮罩 (Alpha 0.0~1.0) 與完整無鋸齒雙斜線圖層！
def make_aa_diag_overlay(on_right=True):
    ss = 4
    poly_im = Image.new("L", (W * ss, H * ss), 0)
    pd = ImageDraw.Draw(poly_im)
    if on_right:
        pts = [(0, 0), (880 * ss, 0), (780 * ss, H * ss), (0, H * ss)]
    else:
        pts = [(1040 * ss, 0), (W * ss, 0), (W * ss, H * ss), (1140 * ss, H * ss)]
    pd.polygon(pts, fill=255)
    alpha_aa = np.array(poly_im.resize((W, H), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0

    # 同步用 4x 超取樣繪製與斜邊共點貼合的品牌深藍主斜線 + 品牌紅平行副斜線
    line_im = Image.new("RGBA", (W * ss, H * ss), (0, 0, 0, 0))
    ld = ImageDraw.Draw(line_im)
    if on_right:
        ld.line([(880 * ss, 0), (780 * ss, H * ss)], fill=C_BLUE + (255,), width=3 * ss)
        ld.line([(895 * ss, 0), (795 * ss, H * ss)], fill=C_RED + (255,), width=2 * ss)
    else:
        ld.line([(1040 * ss, 0), (1140 * ss, H * ss)], fill=C_BLUE + (255,), width=3 * ss)
        ld.line([(1025 * ss, 0), (1125 * ss, H * ss)], fill=C_RED + (255,), width=2 * ss)
    lines_aa = line_im.resize((W, H), Image.Resampling.LANCZOS)
    return alpha_aa[:, :, None], lines_aa

AA_DIAG_LEFT_MASK, AA_LINES_LEFT = make_aa_diag_overlay(True)
AA_DIAG_RIGHT_MASK, AA_LINES_RIGHT = make_aa_diag_overlay(False)

def make_text_box(text, font_size, bg_color, fg_color, pad_x=36, pad_y=18):
    fnt = get_font(FONT_ZH_BOLD, font_size)
    dummy = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    bbox = dummy.textbbox((0, 0), text, font=fnt)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    bw, bh = tw + pad_x * 2, th + pad_y * 2
    im = Image.new("RGBA", (bw, bh), bg_color + (255,) if bg_color else (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.text((pad_x - bbox[0], pad_y - bbox[1]), text, font=fnt, fill=fg_color + (255,))
    return im

exec_layers = []
for ex in EXEC_DATA:
    exec_layers.append({
        "box_blue_l1": make_text_box(ex["l1"], 46, C_BLUE, C_WHITE, 36, 18),
        "box_blue_l1_lg": make_text_box(ex["l1"], 52, C_BLUE, C_WHITE, 40, 18),
        "box_red_l2": make_text_box(ex["l2"], 46, C_RED, C_WHITE, 36, 18),
        "plain_white_l1": make_text_box(ex["l1"], 58, None, C_WHITE, 4, 6),
        "plain_white_l2": make_text_box(ex["l2"], 56, None, C_WHITE, 4, 6),
        "plain_navy_l2": make_text_box(ex["l2"], 54, None, C_NAVY, 4, 6),
        "sig_plain": make_text_box(ex["name"], 30, None, C_BLUE, 2, 4),
        "sig_badge": make_text_box(ex["name"], 26, C_BLUE, C_WHITE, 28, 10),
        "meta_line": make_text_box(f"{ex['id']} / 06 ── 耶誕親筆祝福", 19, None, C_RED, 2, 4),
    })

hero_kicker = make_text_box("──  2026 AVer 耶誕活動", 20, None, C_WHITE, 2, 4)
hero_t1 = make_text_box("給每一位", 88, None, C_WHITE, 4, 8)
hero_t2 = make_text_box("AVer 夥伴", 72, C_BLUE, C_WHITE, 28, 14)
hero_sub = make_text_box("高階主管親筆祝福・歲末獻映", 17, None, C_BLUE, 2, 4)

fin_kicker = make_text_box("──  2026 AVer 耶誕活動", 22, None, C_WHITE, 2, 4)
fin_t1 = make_text_box("感恩同行", 114, None, C_WHITE, 4, 8)
fin_t2 = make_text_box("共創未來", 104, C_BLUE, C_WHITE, 38, 16)
fin_sub1 = make_text_box("耶誕快樂・歲末獻映", 28, None, C_BLUE, 2, 4)
fin_sub2 = make_text_box("2026 AVer 耶誕活動", 17, None, (85, 90, 120), 2, 4)

MOSAIC_BOXES = [
    (892, 14, 336, 560),
    (1242, 48, 294, 526),
    (1550, 14, 354, 560),
    (892, 588, 336, 478),
    (1242, 588, 294, 444),
    (1550, 588, 354, 478),
]
mosaic_crops = [np.array(crop_cover(raw_execs[i], b[2], b[3], 0.5, 0.16), dtype=np.uint8) for i, b in enumerate(MOSAIC_BOXES)]

def paste_rgba_clip(canvas_pil, rgba_im, x, y, reveal_x=1.0, reveal_y=1.0, alpha_mul=1.0):
    if reveal_x <= 0.005 or reveal_y <= 0.005 or alpha_mul <= 0.005:
        return
    cw = max(1, int(rgba_im.width * clamp(reveal_x)))
    ch = max(1, int(rgba_im.height * clamp(reveal_y)))
    sub = rgba_im.crop((0, 0, cw, ch))
    if alpha_mul < 0.995:
        r, g, b, a = sub.split()
        a = a.point(lambda p: int(p * alpha_mul))
        sub = Image.merge("RGBA", (r, g, b, a))
    canvas_pil.paste(sub, (int(x), int(y)), sub)

# 渲染序幕 4x 抗鋸齒貼身標誌外框環繞線 (900 x 420)
def render_aa_halo(trace_p):
    ss = 3
    cw, ch = 900, 420
    hi = Image.new("RGBA", (cw * ss, ch * ss), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hi)
    pts_ss = [(p[0] * ss, p[1] * ss) for p in HALO_PTS]
    hd.line(pts_ss, fill=(29, 32, 136, 26), width=2 * ss)
    n_vis = max(2, int(len(pts_ss) * clamp(trace_p)))
    hd.line(pts_ss[:n_vis], fill=C_RED + (255,), width=3 * ss, joint="curve")
    if 0.008 < trace_p < 0.995:
        hx, hy = pts_ss[n_vis - 1]
        r = 6 * ss
        hd.ellipse([hx - r, hy - r, hx + r, hy + r], fill=C_BLUE + (255,))
    return hi.resize((cw, ch), Image.Resampling.LANCZOS)

def render_frame(t):
    # ---------------- 序幕 (0.00s ~ 2.22s)：底色先現 + 貼身流線外框環繞線從頭跑到尾 ----------------
    if t < 2.22:
        arr = np.full((H, W, 3), C_BG, dtype=np.uint8)
        axis_p = ease_out_expo(prog(t, 0.08, 0.72))
        if axis_p > 0:
            arr[0:int(H * axis_p), 510:512] = (205, 207, 222)
            arr[540:542, 0:int(W * axis_p)] = (205, 207, 222)

        plate_p = ease_out_expo(prog(t, 0.02, 0.48))
        pw = int(900 * plate_p)
        if pw > 2:
            arr[330:750, 510:510 + pw] = C_WHITE
            arr[330:750, 510:min(520, 510 + pw)] = C_BLUE

        im = Image.fromarray(arr)
        logo_a = ease_out_cubic(prog(t, 0.14, 0.38))
        if plate_p > 0.12 and logo_a > 0.02:
            paste_rgba_clip(im, logo_620, 510 + 140, 330 + 113, reveal_x=plate_p, alpha_mul=logo_a)
            if t >= 0.50:
                tp = ease_inout_quart(prog(t, 0.50, 1.24))
                halo_layer = render_aa_halo(tp)
                im.paste(halo_layer, (510, 330), halo_layer)

        if t >= 1.72:
            wp = ease_inout_quart(prog(t, 1.76, 0.46))
            rw = int(W * wp)
            out_arr = np.array(im)
            if rw > 0:
                out_arr[:, W - rw:W] = C_RED
            lead_x = W - rw - 20
            if 2 < lead_x < W - 2:
                out_arr[:, lead_x:lead_x + 2] = C_BLUE
            return out_arr
        return np.array(im)

    # ---------------- 第一幕 (2.22s ~ 5.50s) ----------------
    if t < 5.50:
        arr = np.full((H, W, 3), C_BG, dtype=np.uint8)
        cur_x = 552
        focus_p = ease_out_expo(prog(t, 4.2, 0.4))
        for i, (sw, sh, stop, sdelay, from_bot) in enumerate(STRIP_CFGS):
            sp = ease_out_expo(prog(t, sdelay, 0.56))
            vis_h = int(sh * sp)
            eff_w = min(sw, W - cur_x)
            if vis_h > 2 and eff_w > 4:
                s_np = strip_imgs[i]
                if from_bot:
                    y_start = stop + (sh - vis_h)
                    arr[y_start:stop + sh, cur_x:cur_x + eff_w] = s_np[sh - vis_h:sh, :eff_w]
                else:
                    arr[stop:stop + vis_h, cur_x:cur_x + eff_w] = s_np[0:vis_h, :eff_w]
                b_col = C_RED if (i == 0 and focus_p > 0.3) else C_BLUE
                b_w = 3 if (i == 0 and focus_p > 0.3) else 2
                arr[stop:stop + b_w, cur_x:cur_x + eff_w] = b_col
                arr[stop + sh - b_w:stop + sh, cur_x:cur_x + eff_w] = b_col
                arr[stop:stop + sh, cur_x:cur_x + b_w] = b_col
                arr[stop:stop + sh, cur_x + eff_w - b_w:cur_x + eff_w] = b_col
            cur_x += sw + 14

        shrink_p = ease_out_expo(prog(t, 2.22, 0.58))
        slab_w = int(W - shrink_p * (W - 512))
        slab_h = int(H - shrink_p * (H - 790))
        arr[0:slab_h, 0:slab_w] = C_RED

        lp = ease_out_expo(prog(t, 2.45, 0.55))
        if lp > 0:
            arr[0:int(H * lp), 532:534] = C_BLUE
            arr[790:792, 0:int(532 * lp)] = C_BLUE

        im = Image.fromarray(arr)
        t1_p = ease_out_expo(prog(t, 2.55, 0.52))
        t2_p = ease_out_expo(prog(t, 2.72, 0.54))
        bp = ease_out_expo(prog(t, 2.9, 0.5))

        paste_rgba_clip(im, hero_kicker, 54, 215, 1.0, 1.0, t1_p)
        paste_rgba_clip(im, hero_t1, 50, int(265 + (1 - t1_p) * 24), t1_p, 1.0, t1_p)
        paste_rgba_clip(im, hero_t2, 54, 396, t2_p, 1.0, 1.0)
        paste_rgba_clip(im, logo_175, 54, 902, 1.0, 1.0, bp)
        paste_rgba_clip(im, hero_sub, 54, 976, 1.0, 1.0, bp)

        out_arr = np.array(im)
        exit_w = ease_inout_quart(prog(t, 4.95, 0.55))
        if exit_w > 0:
            out_arr[:, 0:int(W * exit_w)] = C_RED
        return out_arr

    # ---------------- 第二、三幕：六位主管單人祝福 (5.50s ~ 38.50s) ----------------
    if t < 38.50:
        idx = min(5, int((t - 5.50) / 5.50))
        lt = t - (5.50 + idx * 5.50)
        ex = EXEC_DATA[idx]
        lay = exec_layers[idx]

        enter_p = ease_out_expo(prog(lt, 0.0, 0.64))
        l1_p = ease_out_expo(prog(lt, 0.34, 0.52))
        l2_p = ease_out_expo(prog(lt, 0.48, 0.52))
        sig_p = ease_out_expo(prog(lt, 0.64, 0.48))
        exit_w = ease_inout_quart(prog(lt, 4.98, 0.52))
        wipe_from_right = (idx % 2 == 0)

        # 【版型乙：雙幕立體破格（主管 03 左側破格 ＆ 主管 05 右側破格）】
        if ex["variant"] in ("popout-head-left", "popout-head-right"):
            is_left = (ex["variant"] == "popout-head-left")
            arr = np.full((H, W, 3), C_BG_WARM, dtype=np.uint8)
            b_top = int(300 * enter_p)
            b_h = int(H - enter_p * (H - 340))
            bw_blu = int(450 * enter_p)
            if bw_blu > 0 and b_top > 0:
                if is_left:
                    arr[0:b_top, W - bw_blu:W] = C_BLUE
                else:
                    arr[0:b_top, 0:bw_blu] = C_BLUE

            b_end = min(H, b_top + b_h)
            arr[b_top:b_end, :] = C_RED

            if enter_p > 0.05:
                arr[max(0, b_top - 1):min(H, b_top + 2), :] = C_BLUE
                arr[max(0, b_end - 2):min(H, b_end + 1), :] = C_BLUE
                vx = 830 if is_left else (W - 830)
                arr[:, vx:vx + 2] = (195, 198, 222)

            im = Image.fromarray(arr)
            d = ImageDraw.Draw(im)
            fig_x = 72 if is_left else (W - 72 - 710)
            if sig_p > 0.1:
                d.rectangle([fig_x, 300, fig_x + 710, 861], outline=C_BLUE, width=3)

            pop_y = int(24 + (1.0 - ease_out_expo(prog(lt, 0.14, 0.60))) * 44)
            pop_im = pop03_img if is_left else pop05_img
            paste_rgba_clip(im, pop_im, fig_x, pop_y, 1.0, 1.0, ease_out_cubic(prog(lt, 0.08, 0.4)))

            tx = 880 if is_left else 84
            lx_brand = tx if is_left else (tx + 964 - 140)
            paste_rgba_clip(im, logo_140, lx_brand, 124, 1.0, 1.0, l1_p)
            if enter_p > 0.5:
                nx = 1680 if is_left else 92
                d.text((nx, 80), ex["id"], font=get_font(FONT_EN_BOLD, 92), fill=C_WHITE)
                d.text((nx + 120, 124), "/06", font=get_font(FONT_EN_BOLD, 30), fill=(195, 200, 235))

            paste_rgba_clip(im, lay["plain_white_l1"], tx, 412, l1_p, 1.0, 1.0)
            paste_rgba_clip(im, lay["plain_navy_l2"], tx, 702, l2_p, 1.0, 1.0)
            paste_rgba_clip(im, lay["sig_badge"], tx, 844, sig_p, 1.0, sig_p)
            if sig_p > 0.1:
                d.line([tx + 175, 870, tx + 175 + int(180 * sig_p), 870], fill=C_RED, width=3)

            out_arr = np.array(im)

        # 【版型丙：高挑破格貫穿紅帶款（主管 02）】
        elif ex["variant"] == "pierce-left":
            arr = np.full((H, W, 3), C_BG_WARM, dtype=np.uint8)
            b_top = int(360 * enter_p)
            b_h = int(H - enter_p * (H - 330))
            b_end = min(H, b_top + b_h)
            arr[b_top:b_end, :] = C_RED
            if enter_p > 0.05:
                arr[max(0, b_top - 1):min(H, b_top + 2), :] = C_BLUE
                arr[max(0, b_end - 2):min(H, b_end + 1), :] = C_BLUE

            px = 88
            py = int(68 + (1.0 - ease_out_expo(prog(lt, 0.12, 0.58))) * 60)
            py_end = min(H, py + 944)
            arr[py:py_end, px:px + 660] = pierce_imgs[idx][0:(py_end - py), :]
            arr[py:py + 3, px:px + 660] = C_BLUE
            arr[py_end - 3:py_end, px:px + 660] = C_BLUE
            arr[py:py_end, px:px + 3] = C_BLUE
            arr[py:py_end, px + 657:px + 660] = C_BLUE

            im = Image.fromarray(arr)
            tx = 824
            paste_rgba_clip(im, logo_140, tx, 170, 1.0, 1.0, l1_p)
            paste_rgba_clip(im, lay["meta_line"], tx + 165, 182, l1_p, 1.0, l1_p)
            paste_rgba_clip(im, lay["box_blue_l1_lg"], tx, 272, l1_p, 1.0, 1.0)
            paste_rgba_clip(im, lay["plain_white_l2"], tx + 20, 485, l2_p, 1.0, 1.0)
            paste_rgba_clip(im, lay["sig_plain"], tx, 765, 1.0, 1.0, sig_p)
            if sig_p > 0.1:
                d = ImageDraw.Draw(im)
                lx0 = tx + 135
                lx1 = lx0 + int(220 * sig_p)
                d.line([lx0, 788, lx1, 788], fill=C_BLUE, width=3)
                d.rectangle([lx1 - 5, 783, lx1 + 5, 793], fill=C_RED)

            out_arr = np.array(im)

        # 【版型甲：1200px 滿版人物 × 4x 超取樣抗鋸齒斜切建築面與雙斜線 100% 共點對齊（主管 01、04、06）】
        else:
            on_right = (ex["variant"] != "fullbleed-left")
            arr_f = np.full((H, W, 3), (246, 245, 241), dtype=np.float32)
            if on_right:
                arr_f[:, W - 1200:W] = full_imgs_right[idx]
                plane_col = np.array([246, 245, 241], dtype=np.float32)
                arr_f = arr_f * (1.0 - AA_DIAG_LEFT_MASK) + plane_col * AA_DIAG_LEFT_MASK
            else:
                arr_f[:, 0:1200] = full_imgs_left[idx]
                plane_col = np.array([246, 245, 241], dtype=np.float32)
                arr_f = arr_f * (1.0 - AA_DIAG_RIGHT_MASK) + plane_col * AA_DIAG_RIGHT_MASK

            im = Image.fromarray(np.clip(arr_f, 0, 255).astype(np.uint8))
            # 貼上 4x 抗鋸齒雙斜線（依 enter_p 垂直展開，與斜切邊界 100% 貼合零鋸齒！）
            aa_lines = AA_LINES_LEFT if on_right else AA_LINES_RIGHT
            paste_rgba_clip(im, aa_lines, 0, 0, 1.0, enter_p, 1.0)

            d = ImageDraw.Draw(im)
            tx = 154 if on_right else 1080
            paste_rgba_clip(im, lay["meta_line"], tx, 308, l1_p, 1.0, l1_p)
            paste_rgba_clip(im, lay["box_blue_l1"], tx, 355, l1_p, 1.0, 1.0)
            paste_rgba_clip(im, lay["box_red_l2"], tx + (24 if on_right else 0), 464, l2_p, 1.0, 1.0)
            paste_rgba_clip(im, lay["sig_plain"], tx, 616, 1.0, 1.0, sig_p)
            if sig_p > 0.1:
                lx0 = tx + 135
                lx1 = lx0 + int(205 * sig_p)
                d.line([lx0, 639, lx1, 639], fill=C_BLUE, width=3)
                d.rectangle([lx1 - 5, 634, lx1 + 5, 644], fill=C_RED)

            red_w = int(W - enter_p * (W - 116))
            out_arr = np.array(im)
            if on_right:
                out_arr[:, 0:red_w] = C_RED
            else:
                out_arr[:, W - red_w:W] = C_RED

            if enter_p > 0.7:
                im2 = Image.fromarray(out_arr)
                lx_logo = 16 if on_right else (W - 100)
                paste_rgba_clip(im2, logo_white_82, lx_logo, 68, 1.0, 1.0, enter_p)
                d2 = ImageDraw.Draw(im2)
                d2.text((lx_logo + 4, 995), f"{ex['id']}/06", font=get_font(FONT_EN_BOLD, 20), fill=C_WHITE)
                out_arr = np.array(im2)

        if exit_w > 0:
            ew = int(W * exit_w)
            if wipe_from_right:
                out_arr[:, W - ew:W] = C_RED
            else:
                out_arr[:, 0:ew] = C_RED
        return out_arr

    # ---------------- 第四幕：壓軸謝幕 (38.50s ~ 43.00s) ----------------
    lt = t - 38.50
    arr = np.full((H, W, 3), (246, 245, 241), dtype=np.uint8)

    for i, (bx, by, bw, bh) in enumerate(MOSAIC_BOXES):
        mp = ease_out_expo(prog(lt, 0.22 + i * 0.08, 0.55))
        vh = int(bh * mp)
        if vh > 2:
            y0 = by + (bh - vh)
            arr[y0:by + bh, bx:bx + bw] = mosaic_crops[i][bh - vh:bh, :]

    st_p = ease_out_expo(prog(lt, 0.0, 0.68))
    rw = int(W - st_p * (W - 856))
    rh = int(H - st_p * (H - 740))
    arr[0:rh, 0:rw] = C_RED

    if st_p > 0.2:
        arr[0:int(H * st_p), 870:873] = C_BLUE
        arr[740:743, 0:int(870 * st_p)] = C_BLUE

    im = Image.fromarray(arr)
    w1_p = ease_out_expo(prog(lt, 0.42, 0.56))
    w2_p = ease_out_expo(prog(lt, 0.60, 0.58))
    lg_p = ease_out_expo(prog(lt, 0.72, 0.55))

    paste_rgba_clip(im, fin_kicker, 72, 148, 1.0, 1.0, w1_p)
    paste_rgba_clip(im, fin_t1, 68, int(205 + (1 - w1_p) * 32), w1_p, 1.0, w1_p)
    paste_rgba_clip(im, fin_t2, 72, 372, w2_p, 1.0, 1.0)
    paste_rgba_clip(im, logo_235, 68, 875, 1.0, 1.0, lg_p)
    paste_rgba_clip(im, fin_sub1, 492, 868, 1.0, 1.0, lg_p)
    paste_rgba_clip(im, fin_sub2, 588, 916, 1.0, 1.0, lg_p)

    return np.array(im)

def main():
    wav_path = os.path.join(ASSET_DIR, "christmas_runway_bgm.wav")
    out_mp4_public = os.path.join(ASSET_DIR, "2026_AVer_耶誕活動_主管祝福開場影片.mp4")
    out_mp4_export = os.path.join(EXPORT_DIR, "2026_AVer_耶誕活動_主管祝福開場影片.mp4")

    cmd = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}",
        "-r", str(FPS),
        "-i", "-",
        "-i", wav_path,
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        "-shortest",
        out_mp4_public
    ]

    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for f_idx in range(TOTAL_FRAMES):
        sec = f_idx / float(FPS)
        frame_rgb = render_frame(sec)
        proc.stdin.write(frame_rgb.tobytes())
        if (f_idx + 1) % 300 == 0:
            print(f"已渲染影格: {f_idx + 1} / {TOTAL_FRAMES}", flush=True)
    proc.stdin.close()
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"FFmpeg 轉檔失敗 ({ret})")

    shutil.copy2(out_mp4_public, out_mp4_export)
    size_mb = os.path.getsize(out_mp4_public) / (1024 * 1080)
    print(f"成功輸出抗鋸齒雙破格版 1920x1080 30fps 43秒 MP4 正式影片！大小約 {size_mb:.2f} MB")

if __name__ == "__main__":
    main()
