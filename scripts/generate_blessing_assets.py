"""
產生「AVer 2026 聖誕祝福抽獎 — V5 旗艦終極高清版」所有圖層資源：
1. public/assets/blessing/aver_logo.svg & aver_logo_white.svg：
   - 直接自圓展官方原廠檔案 `1_AVer Standard Logo.ai` 無損轉換之企業標準向量 SVG（#1D2088 / #E60012）
   - 網頁以原生向量平滑渲染，100% 不點陣化、無限放大零鋸齒！
2. public/assets/blessing/merry_christmas.png：
   - 獨立高清輕點陣圖層（pixel_size=2 @1376 畫布），字體超清晰銳利同時保有可愛像素階梯質感！
3. public/assets/blessing/scene_clean.png (1024x576)：
   - 背景天空由原本點陣抖色格紋平滑化為「絲滑柔和的夢幻藍紫夜空漸層」，同時完整保留 16-bit 像素雪松森林、雙原木小木屋與白煙
   - 左側卡片與聖誕老人 100% 來自第 0 代最高清原圖，薑餅人與所有裝飾銳利清晰
   - 右上方冬青葉點陣銘牌清空中央白底（交給上層原生向量 aver_logo.svg 呈現）
   - 右下方完整雙角點陣麋鹿 + AVer PTZ 攝影機清空機身舊白字（交給上層原生向量 aver_logo_white.svg 呈現）
4. public/assets/blessing/btn_draw_blank.png：
   - 16-bit 點陣紅色立體無字按鈕
"""

import os
import re
import zlib
import random
from collections import deque
from PIL import Image, ImageFilter

random.seed(2026)

BRAIN_DIR = r"C:\Users\v002651\.gemini\antigravity\brain\b039c49d-a036-49ad-b394-d1ad23781899"
AI_LOGO_PATH = r"c:\Users\v002651\Desktop\福委\聖誕活動\卡片\1_AVer Standard Logo.ai"
CLEAN_STAGE_PATH = os.path.join(BRAIN_DIR, "blessing_v3_clean_stage_final_1795058158087.jpg")
V1_IDLE_PATH = os.path.join(BRAIN_DIR, "blessing_before_draw_1795054069415.jpg")
V2_BG_PATH = os.path.join(BRAIN_DIR, "blessing_bg_no_chars_1795057282819.jpg")
OUT_DIR = r"c:\Users\v002651\Desktop\福委\聖誕活動\賓果遊戲\public\assets\blessing"
GEN0_DRAWN_PATH = os.path.join(OUT_DIR, "original_drawn.jpg")

os.makedirs(OUT_DIR, exist_ok=True)


# ==============================================================================
# 0. 無損轉換圓展官方原廠 1_AVer Standard Logo.ai -> aver_logo.svg & aver_logo_white.svg
# ==============================================================================
def build_official_aver_svgs():
    data = open(AI_LOGO_PATH, "rb").read()
    streams = re.findall(rb"stream\r?\n(.*?)\r?\nendstream", data, re.S)
    dec = zlib.decompress(streams[1]).decode("latin1")
    logo_section = dec.split("547.448 499.35")[0]

    cur_color = "#1D2088"
    paths = []
    all_xs, all_ys = [], []

    blocks = re.split(r"\bq\s+1\s+0\s+0\s+1\s+", logo_section)
    for i, blk in enumerate(blocks):
        if i == 0:
            if "0.902 0 0.071" in blk:
                cur_color = "#E60012"
            elif "0.114 0.125 0.533" in blk:
                cur_color = "#1D2088"
            continue
        lines = [ln.strip() for ln in blk.splitlines() if ln.strip()]
        m_cm = re.match(r"^([-\d.]+)\s+([-\d.]+)\s+cm$", lines[0])
        if not m_cm:
            continue
        tx, ty = float(m_cm.group(1)), float(m_cm.group(2))
        d_cmds = []
        blk_color = cur_color
        for ln in lines[1:]:
            if ln in ("f", "Q"):
                break
            parts = ln.split()
            op = parts[-1]
            nums = [float(v) for v in parts[:-1]]
            if op == "m":
                x, y = tx + nums[0], -(ty + nums[1])
                all_xs.append(x)
                all_ys.append(y)
                d_cmds.append(f"M {x:.3f} {y:.3f}")
            elif op == "l":
                x, y = tx + nums[0], -(ty + nums[1])
                all_xs.append(x)
                all_ys.append(y)
                d_cmds.append(f"L {x:.3f} {y:.3f}")
            elif op == "c":
                x1, y1 = tx + nums[0], -(ty + nums[1])
                x2, y2 = tx + nums[2], -(ty + nums[3])
                x3, y3 = tx + nums[4], -(ty + nums[5])
                all_xs.extend([x1, x2, x3])
                all_ys.extend([y1, y2, y3])
                d_cmds.append(f"C {x1:.3f} {y1:.3f} {x2:.3f} {y2:.3f} {x3:.3f} {y3:.3f}")
            elif op == "y":
                x1, y1 = tx + nums[0], -(ty + nums[1])
                x3, y3 = tx + nums[2], -(ty + nums[3])
                all_xs.extend([x1, x3])
                all_ys.extend([y1, y3])
                d_cmds.append(f"C {x1:.3f} {y1:.3f} {x3:.3f} {y3:.3f} {x3:.3f} {y3:.3f}")
            elif op == "h":
                d_cmds.append("Z")
        paths.append((blk_color, " ".join(d_cmds)))
        after_q = blk.split("Q", 1)[-1]
        if "0.902 0 0.071" in after_q:
            cur_color = "#E60012"
        elif "0.114 0.125 0.533" in after_q:
            cur_color = "#1D2088"

    min_x, max_x = min(all_xs) - 2, max(all_xs) + 2
    min_y, max_y = min(all_ys) - 2, max(all_ys) + 2
    vb_w = max_x - min_x
    vb_h = max_y - min_y

    def write_svg(filename, force_white=False):
        els = [
            f'  <path fill="{"#FFFFFF" if force_white else col}" fill-rule="nonzero" d="{d}"/>'
            for col, d in paths
        ]
        svg = (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{min_x:.2f} {min_y:.2f} {vb_w:.2f} {vb_h:.2f}">\n'
            + "\n".join(els)
            + "\n</svg>\n"
        )
        with open(os.path.join(OUT_DIR, filename), "w", encoding="utf-8") as f:
            f.write(svg)

    write_svg("aver_logo.svg", force_white=False)
    write_svg("aver_logo_white.svg", force_white=True)
    print(f"Official AVer SVG extracted: {len(paths)} paths, aspect={vb_w / vb_h:.3f}")


build_official_aver_svgs()


clean_stage = Image.open(CLEAN_STAGE_PATH).convert("RGBA")
v1_idle = Image.open(V1_IDLE_PATH).convert("RGBA")
v2_bg = Image.open(V2_BG_PATH).convert("RGBA")
gen0 = Image.open(GEN0_DRAWN_PATH).convert("RGBA")

W, H = clean_stage.size  # 1376 x 768
if v1_idle.size != (W, H):
    v1_idle = v1_idle.resize((W, H), Image.Resampling.LANCZOS)
if v2_bg.size != (W, H):
    v2_bg = v2_bg.resize((W, H), Image.Resampling.LANCZOS)

sx = lambda v: int(round(v * W / 1024))
sy = lambda v: int(round(v * H / 576))


def pixelate_rgba(img, pixel_size=3, palette_colors=None):
    iw, ih = img.size
    sw = max(1, int(round(iw / pixel_size)))
    sh = max(1, int(round(ih / pixel_size)))
    alpha = img.getchannel("A")
    sa = alpha.resize((sw, sh), Image.Resampling.BILINEAR).point(lambda a: 255 if a >= 120 else 0)
    srgb = img.convert("RGB").resize((sw, sh), Image.Resampling.BOX)
    if palette_colors:
        srgb = srgb.quantize(
            colors=palette_colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
        ).convert("RGB")
    out = srgb.convert("RGBA")
    out.putalpha(sa)
    return out.resize((iw, ih), Image.Resampling.NEAREST)


def is_cool_bg_pixel(r, g, b):
    if b > 152 and (b - r) >= 18 and g > 110:
        return True
    if b > 205 and r > 180 and g > 190 and (b - r) >= 8:
        return True
    if r > 228 and g > 228 and b > 235:
        return True
    return False


# ==============================================================================
# 1. 將 V3 背景天空轉換為「100% 無矩形、絲滑柔和的夢幻藍紫夜空漸層」
#    - 沿著每棵 16-bit 松樹樹梢、原木小木屋屋頂與兩團煙囪白煙的真實輪廓自然 Flood-Fill，零硬邊！
#    - 左側卡片與聖誕老人區域留給步驟 5 直接以第 0 代高清去背圖疊合，底層天空全寬無縫漸層！
# ==============================================================================
orig_spx = clean_stage.load()

# 先將整片天空背景做一張 100% 絲滑柔和的夢幻藍紫漸層畫布
SKY_STOPS = [
    (0.00, (66, 86, 188)),    # 頂部深邃藍紫夜空
    (0.28, (94, 112, 214)),   # 上中溫柔藍紫
    (0.56, (124, 134, 228)),  # 中段夢幻薰衣草藍紫
    (0.82, (152, 152, 236)),  # 樹梢上方柔霧淡紫
    (1.00, (176, 176, 242)),  # 地平線夢幻雪霧紫藍
]


def sample_smooth_sky(y_norm, x_norm):
    y_clamped = max(0.0, min(1.0, y_norm))
    for i in range(len(SKY_STOPS) - 1):
        t0, c0 = SKY_STOPS[i]
        t1, c1 = SKY_STOPS[i + 1]
        if t0 <= y_clamped <= t1:
            local_t = (y_clamped - t0) / (t1 - t0)
            glow = max(0.0, 1.0 - (((x_norm - 0.72) ** 2) * 2.0 + ((y_clamped - 0.56) ** 2) * 2.8)) * 13.0
            r = min(255, int(round(c0[0] * (1 - local_t) + c1[0] * local_t + glow * 0.8)))
            g = min(255, int(round(c0[1] * (1 - local_t) + c1[1] * local_t + glow * 0.7)))
            b = min(255, int(round(c0[2] * (1 - local_t) + c1[2] * local_t + glow * 0.5)))
            return (r, g, b)
    return SKY_STOPS[-1][1]


def is_solid_foreground_scenery(x, y, r, g, b):
    """判定是否已碰到下方真實前景景物（像素松樹林、雙原木小木屋、屋頂白雪或濃白煙），遇即停！"""
    # 1. 右側大煙囪向上飄的 16-bit 淡藍灰白煙（只保留煙本體，排除右側孤立雪晶）
    if 1225 <= x <= 1352 and 255 <= y <= 405:
        if r > 152 and g > 152 and abs(r - g) < 12 and (b - r) < 48:
            return True
    # 2. 左側小木屋飄升白煙
    if 704 <= x <= 785 and 400 <= y <= 475:
        if r > 142 and g > 142 and abs(r - g) < 12 and (b - r) < 48:
            return True
    # 3. 高空 (y < 365) 除上述煙霧外全是天空與靜態雪晶
    if y < 365:
        return False
    # 4. 深藍／深青松樹樹冠與屋簷深色描邊（實測松樹 R<=65, B<=152；天空所有紫點陣 R>=95, B>=162！）
    if b < 158 or r < 82:
        return True
    # 5. 原木小木屋褐色屋簷／木牆／紅棕煙囪／暖黃窗戶
    if r > g + 28 and b < 175:
        return True
    # 6. 松樹樹頂積雪與屋頂厚雪（y >= 410 且偏白亮低彩度，排除最右側孤立大雪晶！）
    if y >= 408 and r > 165 and g > 168 and (b - r) < 42:
        if not (1292 <= x <= 1358 and 382 <= y <= 440):
            return True
    # 7. 低處地面雪丘 (y >= 502)
    if y >= 502:
        return True
    return False


# 從整條頂部邊界自由 Flood-Fill（左側卡片區 x=78..604 在 y<440 內一樣填滿平滑天空，
# 等步驟 5 再把第 0 代透明卡片與聖誕老人無縫疊回，完全杜絕任何矩形接縫！）
sky_vis = [[False] * W for _ in range(H)]
sq = deque()
for x in range(W):
    sky_vis[0][x] = True
    sq.append((x, 0))

while sq:
    ux, uy = sq.popleft()
    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        nx, ny = ux + dx, uy + dy
        if 0 <= nx < W and 0 <= ny < 505 and not sky_vis[ny][nx]:
            # 在左側卡片區內部 (x=88..598, y<485) 強制視為可通過天空，確保聖誕老人與卡片四周 100% 都是絲滑漸層！
            if 88 <= nx <= 598 and ny < 485:
                sky_vis[ny][nx] = True
                sq.append((nx, ny))
                continue
            r, g, b, _ = orig_spx[nx, ny]
            if not is_solid_foreground_scenery(nx, ny, r, g, b):
                sky_vis[ny][nx] = True
                sq.append((nx, ny))

# 產生柔和 1.5px 羽化天空遮罩，讓樹梢與白煙外緣自然柔和融入夢幻夜空
sky_mask_img = Image.new("L", (W, H), 0)
sm_px = sky_mask_img.load()
for y in range(H):
    for x in range(W):
        if sky_vis[y][x]:
            sm_px[x, y] = 255
sky_mask_soft = sky_mask_img.filter(ImageFilter.GaussianBlur(radius=1.4))
sms_px = sky_mask_soft.load()

stage_smooth_sky = clean_stage.copy()
ss_px = stage_smooth_sky.load()
for y in range(0, 505):
    yn = y / 490.0
    for x in range(W):
        m_val = sms_px[x, y]
        if m_val == 0:
            continue
        sr, sg, sb = sample_smooth_sky(yn, x / float(W))
        if m_val >= 250:
            ss_px[x, y] = (sr, sg, sb, 255)
        else:
            alpha = m_val / 255.0
            or_, og, ob, _ = orig_spx[x, y]
            ss_px[x, y] = (
                int(sr * alpha + or_ * (1 - alpha)),
                int(sg * alpha + og * (1 - alpha)),
                int(sb * alpha + ob * (1 - alpha)),
                255,
            )


# ==============================================================================
# 2. 去背並點陣化「完整雙角麋鹿 + AVer PTZ 攝影機」（清空機身底座白字改由原廠向量 SVG 疊加！）
# ==============================================================================
cx1, cy1, cx2, cy2 = sx(450), sy(318), sx(890), H
crop = v1_idle.crop((cx1, cy1, cx2, cy2)).convert("RGBA")
cw, ch = crop.size
cpx = crop.load()

for y in range(0, sy(32)):
    for x in range(sx(150), cw):
        cpx[x, y] = (0, 0, 0, 0)

visited = [[False] * cw for _ in range(ch)]
q = deque()
for x in range(cw):
    q.append((x, 0))
for y in range(ch):
    q.append((0, y))
    q.append((cw - 1, y))
for x in list(range(0, sx(45))) + list(range(cw - sx(50), cw)):
    q.append((x, ch - 1))

while q:
    ux, uy = q.popleft()
    if ux < 0 or ux >= cw or uy < 0 or uy >= ch or visited[uy][ux]:
        continue
    r, g, b, a = cpx[ux, uy]
    if a == 0 or is_cool_bg_pixel(r, g, b):
        visited[uy][ux] = True
        cpx[ux, uy] = (0, 0, 0, 0)
        q.append((ux + 1, uy))
        q.append((ux - 1, uy))
        q.append((ux, uy + 1))
        q.append((ux, uy - 1))

sq2 = deque()
s_vis = [[False] * cw for _ in range(ch)]
for x in range(cw):
    r, g, b, a = cpx[x, ch - 1]
    if a > 0 and b > 195 and r > 170 and g > 180:
        sq2.append((x, ch - 1))
        s_vis[ch - 1][x] = True

while sq2:
    ux, uy = sq2.popleft()
    cpx[ux, uy] = (0, 0, 0, 0)
    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        nx, ny = ux + dx, uy + dy
        if 0 <= nx < cw and ch - sy(42) <= ny < ch and not s_vis[ny][nx]:
            r, g, b, a = cpx[nx, ny]
            if a > 0 and b > 188 and r > 160 and g > 172 and (b - r) >= 5:
                s_vis[ny][nx] = True
                sq2.append((nx, ny))

for _ in range(2):
    to_clear = []
    for y in range(1, ch - 1):
        for x in range(1, cw - 1):
            r, g, b, a = cpx[x, y]
            if a == 0:
                continue
            if any(cpx[x + dx, y + dy][3] == 0 for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]):
                if b > 145 and (b - r) >= 16 and r > 95:
                    to_clear.append((x, y))
    for x, y in to_clear:
        cpx[x, y] = (0, 0, 0, 0)

comp_id = [[-1] * cw for _ in range(ch)]
cid = 0
comp_stats = []
for y in range(ch):
    for x in range(cw):
        if cpx[x, y][3] > 0 and comp_id[y][x] == -1:
            size = 0
            sr = sg = sb = 0
            cq = deque([(x, y)])
            comp_id[y][x] = cid
            while cq:
                ux, uy = cq.popleft()
                r, g, b, _ = cpx[ux, uy]
                size += 1
                sr += r
                sg += g
                sb += b
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = ux + dx, uy + dy
                    if 0 <= nx < cw and 0 <= ny < ch and cpx[nx, ny][3] > 0 and comp_id[ny][nx] == -1:
                        comp_id[ny][nx] = cid
                        cq.append((nx, ny))
            comp_stats.append((size, sr / size, sg / size, sb / size))
            cid += 1

for y in range(ch):
    for x in range(cw):
        c = comp_id[y][x]
        if c != -1:
            sz, ar, ag, ab = comp_stats[c]
            is_yellow = sz >= 70 and ar > 180 and ag > 155 and ab < 150
            if sz < 2000 and not is_yellow:
                cpx[x, y] = (0, 0, 0, 0)

cbbox = crop.getbbox()
if cbbox:
    crop = crop.crop(cbbox)

TARGET_CHAR_W = 504
TARGET_CHAR_H = int(round(crop.height * (TARGET_CHAR_W / crop.width)))
chars_hi = crop.resize((TARGET_CHAR_W, TARGET_CHAR_H), Image.Resampling.LANCZOS)
chars_pixel = pixelate_rgba(chars_hi, pixel_size=3, palette_colors=None)

# 清除攝影機機身底座原本模糊白字區域，改由網頁最上層原生平滑向量 aver_logo_white.svg 呈現！
cp_px = chars_pixel.load()
cam_lx1, cam_ly1 = int(TARGET_CHAR_W * 0.67), int(TARGET_CHAR_H * 0.72)
cam_lx2, cam_ly2 = int(TARGET_CHAR_W * 0.87), int(TARGET_CHAR_H * 0.85)
for ly in range(cam_ly1, cam_ly2):
    # 取左右兩側機身深灰塗裝顏色填補，自然保留底座水平光影！
    l_col = cp_px[cam_lx1 - 4, ly]
    r_col = cp_px[cam_lx2 + 4, ly]
    for lx in range(cam_lx1, cam_lx2):
        t = (lx - cam_lx1) / float(max(1, cam_lx2 - cam_lx1))
        cp_px[lx, ly] = (
            int(l_col[0] * (1 - t) + r_col[0] * t),
            int(l_col[1] * (1 - t) + r_col[1] * t),
            int(l_col[2] * (1 - t) + r_col[2] * t),
            255,
        )


# ==============================================================================
# 3. 擷取 AVer 銘牌空框、獨立高清微點陣 MERRY CHRISTMAS、與點陣無字按鈕
# ==============================================================================
def extract_v2_sky_element(src_img, x1, y1, x2, y2):
    el = src_img.crop((x1, y1, x2, y2)).convert("RGBA")
    ew, eh = el.size
    epx = el.load()
    vis = [[False] * ew for _ in range(eh)]
    eq = deque()
    for x in range(ew):
        eq.append((x, 0))
        eq.append((x, eh - 1))
    for y in range(eh):
        eq.append((0, y))
        eq.append((ew - 1, y))
    while eq:
        ux, uy = eq.popleft()
        if ux < 0 or ux >= ew or uy < 0 or uy >= eh or vis[uy][ux]:
            continue
        r, g, b, _ = epx[ux, uy]
        if b > 168 and (b - r) > 30 and g > 98:
            vis[uy][ux] = True
            epx[ux, uy] = (0, 0, 0, 0)
            eq.append((ux + 1, uy))
            eq.append((ux - 1, uy))
            eq.append((ux, uy + 1))
            eq.append((ux, uy - 1))
    for y in range(1, eh - 1):
        for x in range(1, ew - 1):
            r, g, b, a = epx[x, y]
            if a > 0 and b > 152 and (b - r) > 20:
                if any(epx[x + dx, y + dy][3] == 0 for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]):
                    epx[x, y] = (0, 0, 0, 0)
    bb = el.getbbox()
    return el.crop(bb) if bb else el


el_logo_raw = extract_v2_sky_element(v2_bg, 770, 55, 1215, 143)
el_merry_raw = extract_v2_sky_element(v2_bg, 675, 144, 1272, 220)
el_btn_raw = extract_v2_sky_element(v2_bg, 760, 236, 1185, 342)

# (3A) 製作 16-bit 點陣冬青葉「空白米白銘牌」，徹底清除內部原本的 AVer 字，
#      改由網頁上層原生平滑企業標準向量 `aver_logo.svg` 呈現（100% 不點陣化！）
el_logo_plaque = pixelate_rgba(el_logo_raw, pixel_size=3, palette_colors=48)
lw, lh = el_logo_plaque.size
lpx = el_logo_plaque.load()
# 採樣銘牌內部乾淨奶油米白色
plaque_cream = lpx[int(lw * 0.28), int(lh * 0.22)]
lx1, ly1, lx2, ly2 = int(lw * 0.24), int(lh * 0.16), int(lw * 0.76), int(lh * 0.84)
for y in range(ly1, ly2):
    for x in range(lx1, lx2):
        lpx[x, y] = (plaque_cream[0], plaque_cream[1], plaque_cream[2], 255)

# (3B) 獨立高解析度「清楚＋輕微點陣化」的 MERRY CHRISTMAS 圖層 -> merry_christmas.png！
#      在 1376 畫布原尺寸上使用精緻 pixel_size=2 微點陣化（筆劃超清晰銳利，外框仍保有可愛像素點陣感！）
el_merry_crisp = pixelate_rgba(el_merry_raw, pixel_size=2, palette_colors=48)
el_merry_crisp.save(os.path.join(OUT_DIR, "merry_christmas.png"))

# (3C) 16-bit 點陣無字紅色立體按鈕 btn_draw_blank.png
btn_blank = el_btn_raw.copy()
bw, bh = btn_blank.size
bpx = btn_blank.load()
for ly in range(int(bh * 0.17), int(bh * 0.83)):
    samples = []
    for sx_i in list(range(int(bw * 0.08), int(bw * 0.16))) + list(range(int(bw * 0.84), int(bw * 0.92))):
        sr, sg, sb, sa = bpx[sx_i, ly]
        if sa > 0 and sr > 150 and sg < 55 and sb < 55:
            samples.append((sr, sg, sb))
    if not samples:
        samples = [(208, 22, 24)]
    ar = int(sum(p[0] for p in samples) / len(samples))
    ag = int(sum(p[1] for p in samples) / len(samples))
    ab = int(sum(p[2] for p in samples) / len(samples))
    for lx in range(int(bw * 0.17), int(bw * 0.83)):
        j = random.choice([-1, 0, 0, 1])
        bpx[lx, ly] = (max(0, min(255, ar + j)), max(0, min(255, ag + j)), max(0, min(255, ab + j)), 255)

btn_blank_pixel = pixelate_rgba(btn_blank, pixel_size=3, palette_colors=36)
btn_blank_pixel.resize((int(round(bw * 1024 / W)), int(round(bh * 576 / H))), Image.Resampling.NEAREST).save(
    os.path.join(OUT_DIR, "btn_draw_blank.png")
)


# ==============================================================================
# 4. 合成平滑夢幻藍紫天空舞台（不含 AVer 向量字、不含 MERRY CHRISTMAS，均由上層高清獨立渲染！）
# ==============================================================================
canvas = stage_smooth_sky.copy()
TARGET_CX = sx(747)


def paste_centered(target_img, el, center_x, top_y):
    px_x = int(round(center_x - el.width / 2))
    target_img.alpha_composite(el, (px_x, int(round(top_y))))
    return px_x, int(round(top_y))


# 銘牌空框單獨上移至 sy(76)
plaque_x, plaque_y = paste_centered(canvas, el_logo_plaque, TARGET_CX, sy(76))
# MERRY CHRISTMAS 獨立圖層位置維持 sy(151)
merry_x = int(round(TARGET_CX - el_merry_crisp.width / 2))
merry_y = sy(151)

# 貼上完整雙角點陣麋鹿 + 機身已清空舊字的 AVer PTZ 攝影機
char_top_px = H - chars_pixel.height + sy(2)
char_left_px = int(round(TARGET_CX - chars_pixel.width / 2))
canvas.alpha_composite(chars_pixel, (char_left_px, char_top_px))

final_1024 = canvas.resize((1024, 576), Image.Resampling.LANCZOS)


# ==============================================================================
# 5. 無損移植第 0 代超清晰銳利的左側「聖誕老人 + 卡片外框 + 薑餅人等所有裝飾」
# ==============================================================================
card_crop = gen0.crop((54, 0, 458, 576)).convert("RGBA")
kw, kh = card_crop.size
kpx = card_crop.load()

CARD_R, CARD_G, CARD_B = 253, 243, 226
GEN0_CLEAR_BANDS = [
    (146, 190, 162 - 54, 355 - 54),
    (190, 280, 146 - 54, 368 - 54),
    (280, 303, 110 - 54, 393 - 54),
    (303, 412, 118 - 54, 378 - 54),
    (412, 502, 118 - 54, 384 - 54),
    (502, 528, 144 - 54, 376 - 54),
    (528, 566, 174 - 54, 344 - 54),
]
for y1, y2, x1, x2 in GEN0_CLEAR_BANDS:
    for y in range(y1, y2):
        for x in range(x1, x2):
            j = random.choice([-1, 0, 0, 0, 1])
            kpx[x, y] = (min(255, CARD_R + j), min(255, CARD_G + j), min(255, CARD_B + j), 255)


def is_gen0_outer_bg(r, g, b):
    if b > 140 and (b - r) >= 24 and g > 85:
        return True
    if b > 195 and r > 165 and g > 175 and (b - r) >= 10:
        return True
    return False


kvis = [[False] * kw for _ in range(kh)]
kq = deque()
for x in range(kw):
    kq.append((x, 0))
for y in range(kh):
    kq.append((0, y))
    kq.append((kw - 1, y))

while kq:
    ux, uy = kq.popleft()
    if ux < 0 or ux >= kw or uy < 0 or uy >= kh or kvis[uy][ux]:
        continue
    r, g, b, _ = kpx[ux, uy]
    if is_gen0_outer_bg(r, g, b):
        kvis[uy][ux] = True
        kpx[ux, uy] = (0, 0, 0, 0)
        kq.append((ux + 1, uy))
        kq.append((ux - 1, uy))
        kq.append((ux, uy + 1))
        kq.append((ux, uy - 1))

for _ in range(2):
    clr = []
    for y in range(1, kh - 1):
        for x in range(1, kw - 1):
            r, g, b, a = kpx[x, y]
            if a == 0:
                continue
            if any(kpx[x + dx, y + dy][3] == 0 for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]):
                if b > 135 and (b - r) >= 16 and r > 80:
                    clr.append((x, y))
    for x, y in clr:
        kpx[x, y] = (0, 0, 0, 0)

kcomp = [[-1] * kw for _ in range(kh)]
kcid = 0
kstats = []
for y in range(kh):
    for x in range(kw):
        if kpx[x, y][3] > 0 and kcomp[y][x] == -1:
            sz = 0
            sr = sg = sb = 0
            q2 = deque([(x, y)])
            kcomp[y][x] = kcid
            while q2:
                ux, uy = q2.popleft()
                r, g, b, _ = kpx[ux, uy]
                sz += 1
                sr += r
                sg += g
                sb += b
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = ux + dx, uy + dy
                    if 0 <= nx < kw and 0 <= ny < kh and kpx[nx, ny][3] > 0 and kcomp[ny][nx] == -1:
                        kcomp[ny][nx] = kcid
                        q2.append((nx, ny))
            kstats.append((sz, sr / sz, sg / sz, sb / sz))
            kcid += 1

for y in range(kh):
    for x in range(kw):
        c = kcomp[y][x]
        if c != -1:
            sz, ar, ag, ab = kstats[c]
            is_yellow = sz >= 18 and ar > 180 and ag > 145 and ab < 135
            if sz < 5000 and not is_yellow:
                kpx[x, y] = (0, 0, 0, 0)

final_1024.alpha_composite(card_crop, (54, 0))
final_1024.save(os.path.join(OUT_DIR, "scene_clean.png"))

# 計算獨立向量 AVer Logo（銘牌＋攝影機底座）與獨立 MERRY CHRISTMAS 圖層的精準 CSS 百分比座標！
# 1) 銘牌內官方向量 AVer Logo 置中槽位
logo_box_x = plaque_x + lw * 0.255
logo_box_y = plaque_y + lh * 0.21
logo_box_w = lw * 0.49
logo_box_h = lh * 0.58

# 2) 攝影機機身底座白色官方向量 AVer Logo 槽位
cam_svg_x = char_left_px + TARGET_CHAR_W * 0.718
cam_svg_y = char_top_px + TARGET_CHAR_H * 0.752
cam_svg_w = TARGET_CHAR_W * 0.125
cam_svg_h = TARGET_CHAR_H * 0.072

print("=== V5 OVERLAY CSS PERCENTAGES ===")
print(
    f"AVer Plaque Vector SVG: left={logo_box_x/W*100:.2f}%, top={logo_box_y/H*100:.2f}%, "
    f"width={logo_box_w/W*100:.2f}%, height={logo_box_h/H*100:.2f}%"
)
print(
    f"MERRY CHRISTMAS Crisp Layer: left={merry_x/W*100:.2f}%, top={merry_y/H*100:.2f}%, "
    f"width={el_merry_crisp.width/W*100:.2f}%, height={el_merry_crisp.height/H*100:.2f}%"
)
print(
    f"Camera Body White Vector SVG: left={cam_svg_x/W*100:.2f}%, top={cam_svg_y/H*100:.2f}%, "
    f"width={cam_svg_w/W*100:.2f}%, height={cam_svg_h/H*100:.2f}%"
)
