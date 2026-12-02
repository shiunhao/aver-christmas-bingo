# -*- coding: utf-8 -*-
"""
準備 2026 AVer 耶誕活動「高階主管祝福開場影片」所需之高畫質影像素材與 43 秒時尚聖誕配樂音軌
"""

import os
import math
import wave
import struct
import shutil
import subprocess
from PIL import Image, ImageFilter, ImageEnhance

WORKSPACE_DIR = r"c:\Users\v002651\Desktop\福委\聖誕活動\賓果遊戲"
OUT_ASSET_DIR = os.path.join(WORKSPACE_DIR, "public", "assets", "opening")
os.makedirs(OUT_ASSET_DIR, exist_ok=True)

ARTIFACT_DIR = r"C:\Users\v002651\.gemini\antigravity\brain\12cd52cf-4c88-4384-800c-8b24f64a5083"
SCRATCH_DIR = os.path.join(ARTIFACT_DIR, "scratch")

# ---------------------------------------------------------
# 1. 複製原廠標準標誌圖檔至專案靜態目錄
# ---------------------------------------------------------
for fn in ["aver_logo_sm.png", "aver_logo_white_sm.png", "aver_pure_standard_logo.png"]:
    src = os.path.join(SCRATCH_DIR, fn)
    if os.path.exists(src):
        shutil.copy2(src, os.path.join(OUT_ASSET_DIR, fn))

# ---------------------------------------------------------
# 2. 產生六位主管高解析度滿版肖像與破格去背圖層
# ---------------------------------------------------------
img_lux2 = Image.open(os.path.join(ARTIFACT_DIR, "luxury_sb_02_1795575474677.jpg")).convert("RGB")
img_lux3 = Image.open(os.path.join(ARTIFACT_DIR, "luxury_sb_03_1795575475536.jpg")).convert("RGB")
img_sb1 = Image.open(os.path.join(ARTIFACT_DIR, "storyboard_01_1795574517416.jpg")).convert("RGB")

def upscale_editorial(im, scale=3, sat=0.82, contrast=1.06, bright=0.98):
    w, h = im.size
    up = im.resize((w * scale, h * scale), Image.Resampling.LANCZOS)
    up = up.filter(ImageFilter.UnsharpMask(radius=1.5, percent=120, threshold=2))
    up = ImageEnhance.Color(up).enhance(sat)
    up = ImageEnhance.Contrast(up).enhance(contrast)
    up = ImageEnhance.Brightness(up).enhance(bright)
    return up

def smart_crop(img, box, ix=16, iy=16):
    sub = img.crop(box)
    w, h = sub.size
    px = sub.load()
    bg = px[2, 2]
    xs, ys = [], []
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b = px[x, y]
            if abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]) > 32:
                xs.append(x)
                ys.append(y)
    if not xs:
        return sub
    return sub.crop((min(xs) + ix, min(ys) + iy, max(xs) - ix, max(ys) - iy))

# 主管 01（男・書櫃辦公室）
e01 = upscale_editorial(img_lux2.crop((48, 48, 646, 724)), scale=2, sat=0.95, contrast=1.03, bright=1.0)
# 主管 02（女・落地窗辦公室）
e02 = upscale_editorial(smart_crop(img_sb1, (890, 60, 1128, 395), 16, 16), scale=4, sat=0.80, contrast=1.07, bright=0.98)
# 主管 03（男・純白科技研發廠房）
e03 = upscale_editorial(img_lux3.crop((92, 86, 616, 686)), scale=2, sat=0.96, contrast=1.04, bright=1.0)
# 主管 04（男・現代辦公椅）
e04 = upscale_editorial(smart_crop(img_sb1, (655, 395, 895, 730), 16, 16), scale=4, sat=0.80, contrast=1.07, bright=0.98)
# 主管 05（女・藝術掛畫辦公室）
e05 = upscale_editorial(smart_crop(img_sb1, (890, 395, 1128, 730), 16, 16), scale=4, sat=0.80, contrast=1.07, bright=0.98)
# 主管 06（男・寬敞辦公桌前）
e06 = upscale_editorial(smart_crop(img_sb1, (1120, 395, 1358, 730), 16, 16), scale=4, sat=0.80, contrast=1.07, bright=0.98)

exec_imgs = [e01, e02, e03, e04, e05, e06]
for idx, im in enumerate(exec_imgs, 1):
    im.save(os.path.join(OUT_ASSET_DIR, f"exec_{idx:02d}.jpg"), quality=94)

# 為第 03 位廠房主管製作精修無殘影「頭頂衝破邊界」破格透明 PNG
p03_raw = img_lux3.crop((92, 86, 616, 686))
pw, ph = p03_raw.size
p03_rgba = p03_raw.convert("RGBA")
px3 = p03_raw.load()
alpha3 = Image.new("L", (pw, ph), 255)
a3 = alpha3.load()
cut_line_y = 205
for y in range(cut_line_y):
    for x in range(pw):
        r, g, b = px3[x, y]
        lum = r * 0.299 + g * 0.587 + b * 0.114
        sat = max(r, g, b) - min(r, g, b)
        if x < 176 or x > 350:
            a3[x, y] = 0
        elif lum < 142 or (sat > 24 and lum < 222):
            a3[x, y] = 255
        elif lum < 172 and sat > 12:
            a3[x, y] = int((172 - lum) / 30.0 * 255)
        else:
            a3[x, y] = 0
alpha3 = alpha3.filter(ImageFilter.GaussianBlur(1.2))
for y in range(cut_line_y, ph):
    for x in range(pw):
        alpha3.putpixel((x, y), 255)
p03_rgba.putalpha(alpha3)
p03_rgba = p03_rgba.resize((pw * 2, ph * 2), Image.Resampling.LANCZOS)
p03_rgba.save(os.path.join(OUT_ASSET_DIR, "exec_03_popout.png"))
print("六位主管高解析度影像與破格圖層已輸出至:", OUT_ASSET_DIR)

# ---------------------------------------------------------
# 3. 合成 43.00 秒「時尚秀場版《聖誕鈴聲 Jingle Bells》」立體聲配樂 (120 BPM)
# ---------------------------------------------------------
SR = 44100
DURATION = 43.0
N_SAMPLES = int(SR * DURATION)

# 以純 Python / numpy 進行高品質音色合成（晶瑩鐘琴 + 溫暖電鋼琴和弦 + 清脆聖誕雪鈴 + 時尚極簡低音節拍 + 大色塊轉場音效）
import numpy as np

t = np.linspace(0, DURATION, N_SAMPLES, endpoint=False)
left = np.zeros(N_SAMPLES, dtype=np.float64)
right = np.zeros(N_SAMPLES, dtype=np.float64)

def midi_to_freq(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))

# 晶瑩時尚鐘琴 + 柔和電鋼琴混合音色
def add_bell_note(start_s, dur_s, midi_note, vel=0.22, pan=0.0):
    i0 = int(start_s * SR)
    i1 = min(N_SAMPLES, int((start_s + dur_s + 0.45) * SR))
    if i0 >= N_SAMPLES or i1 <= i0:
        return
    lt = np.arange(i1 - i0) / SR
    f = midi_to_freq(midi_note)
    # 基頻 + 高次泛音呈現清澈時尚玻璃鐘琴感
    env = np.exp(-lt * 3.8) * (1.0 - np.exp(-lt * 140.0))
    env_shine = np.exp(-lt * 11.0) * (1.0 - np.exp(-lt * 220.0))
    sig = (
        0.68 * np.sin(2 * np.pi * f * lt) * env +
        0.22 * np.sin(2 * np.pi * f * 2.0 * lt) * env +
        0.12 * np.sin(2 * np.pi * f * 3.0 * lt) * env_shine +
        0.06 * np.sin(2 * np.pi * f * 4.02 * lt) * env_shine
    ) * vel
    l_gain = math.sqrt(0.5 * (1.0 - pan))
    r_gain = math.sqrt(0.5 * (1.0 + pan))
    left[i0:i1] += sig * l_gain
    right[i0:i1] += sig * r_gain

# 溫暖時尚爵士和弦鋪底 (Maj7 / Add9 Electric Piano Pad)
def add_warm_chord(start_s, dur_s, midi_notes, vel=0.075):
    i0 = int(start_s * SR)
    i1 = min(N_SAMPLES, int((start_s + dur_s + 0.25) * SR))
    if i0 >= N_SAMPLES or i1 <= i0:
        return
    lt = np.arange(i1 - i0) / SR
    attack = np.minimum(1.0, lt / 0.06)
    release = np.clip((dur_s + 0.25 - lt) / 0.28, 0.0, 1.0)
    env = attack * np.exp(-lt * 1.1) * release
    for idx, m in enumerate(midi_notes):
        f = midi_to_freq(m)
        pan = -0.25 + 0.5 * (idx / max(1, len(midi_notes) - 1))
        tone = (np.sin(2 * np.pi * f * lt) + 0.25 * np.sin(2 * np.pi * f * 2.0 * lt)) * env * vel
        left[i0:i1] += tone * math.sqrt(0.5 * (1.0 - pan))
        right[i0:i1] += tone * math.sqrt(0.5 * (1.0 + pan))

# 清脆聖誕雪鈴 (Sleigh Bells：多頻金屬泛音叢集 + 高通包絡)
rng = np.random.default_rng(20261225)
def add_sleigh_bell(start_s, vel=0.065, pan=0.15):
    dur = 0.22
    i0 = int(start_s * SR)
    i1 = min(N_SAMPLES, int((start_s + dur) * SR))
    if i0 >= N_SAMPLES or i1 <= i0:
        return
    lt = np.arange(i1 - i0) / SR
    # 兩次極近微擊模擬真實雪鈴串晃動聲
    env = (np.exp(-lt * 26.0) + 0.45 * np.exp(-np.maximum(0, lt - 0.028) * 32.0)) * (1.0 - np.exp(-lt * 300.0))
    noise = rng.standard_normal(i1 - i0)
    # 疊加高頻清脆金屬鈴聲共振頻率
    shimmer = (
        np.sin(2 * np.pi * 4850 * lt) +
        0.8 * np.sin(2 * np.pi * 6240 * lt) +
        0.7 * np.sin(2 * np.pi * 7820 * lt) +
        0.5 * np.sin(2 * np.pi * 9350 * lt)
    ) * 0.35
    sig = (noise * 0.28 + shimmer) * env * vel
    left[i0:i1] += sig * math.sqrt(0.5 * (1.0 - pan))
    right[i0:i1] += sig * math.sqrt(0.5 * (1.0 + pan))

# 時尚秀場極簡深沉大鼓與清脆彈指 (Minimal Runway Kick & Crisp Rim/Snap)
def add_kick(start_s, vel=0.28):
    dur = 0.24
    i0 = int(start_s * SR)
    i1 = min(N_SAMPLES, int((start_s + dur) * SR))
    if i0 >= N_SAMPLES or i1 <= i0:
        return
    lt = np.arange(i1 - i0) / SR
    freq_sweep = 52.0 + 95.0 * np.exp(-lt * 38.0)
    phase = 2 * np.pi * np.cumsum(freq_sweep) / SR
    env = np.exp(-lt * 13.5)
    sig = np.sin(phase) * env * vel
    left[i0:i1] += sig
    right[i0:i1] += sig

def add_crisp_snap(start_s, vel=0.11):
    dur = 0.09
    i0 = int(start_s * SR)
    i1 = min(N_SAMPLES, int((start_s + dur) * SR))
    if i0 >= N_SAMPLES or i1 <= i0:
        return
    lt = np.arange(i1 - i0) / SR
    env = np.exp(-lt * 55.0)
    sig = (rng.standard_normal(i1 - i0) * 0.55 + np.sin(2 * np.pi * 2150 * lt) * 0.45) * env * vel
    left[i0:i1] += sig * 0.92
    right[i0:i1] += sig * 1.05

# 大片重點紅色塊橫掃過門音效 (Silk Runway Whoosh)
def add_colorblock_whoosh(center_s, intensity=0.09):
    dur = 0.48
    i0 = max(0, int((center_s - 0.24) * SR))
    i1 = min(N_SAMPLES, int((center_s + 0.24) * SR))
    if i1 <= i0:
        return
    lt = np.linspace(-1.0, 1.0, i1 - i0)
    env = np.exp(-(lt ** 2) * 5.5) * intensity
    # 平滑低中頻氣流過渡感
    raw = rng.standard_normal(i1 - i0)
    kernel = np.ones(18) / 18.0
    smooth_noise = np.convolve(raw, kernel, mode="same")
    pan_curve = np.clip(lt, -0.8, 0.8)
    left[i0:i1] += smooth_noise * env * np.sqrt(0.5 * (1.0 - pan_curve))
    right[i0:i1] += smooth_noise * env * np.sqrt(0.5 * (1.0 + pan_curve))

# 120 BPM => 1 拍 (Beat) = 0.50 秒, 1 小節 (4拍) = 2.00 秒
BEAT = 0.50

# 00.00 ~ 02.50：序幕（Logo 底色顯影 + 跑線清脆琶音 + 02.0s 大色塊橫掃進入副歌！）
intro_arp = [(0.10, 67), (0.35, 71), (0.60, 74), (0.85, 78), (1.10, 79), (1.35, 83), (1.60, 86)]
for st, mn in intro_arp:
    add_bell_note(st, 0.4, mn, vel=0.16, pan=(mn - 76) * 0.03)
add_warm_chord(0.0, 2.2, [55, 62, 66, 71], vel=0.065)  # Gmaj7 時尚開場和弦

# 《Jingle Bells》經典副歌與主歌旋律 (G Major，120 BPM，從第 2.50 秒對準第一幕展開！)
# Jingle bells, jingle bells, jingle all the way...
# G Major 音階 MIDI: D4=62, E4=64, F#4=66, G4=67, A4=69, B4=71, C5=72, D5=74, E5=76, G5=79
chorus_phrase_A = [
    # 小節 1: B B B - | 小節 2: B B B -
    (0.0, 0.45, 71), (0.5, 0.45, 71), (1.0, 0.9, 71),
    (2.0, 0.45, 71), (2.5, 0.45, 71), (3.0, 0.9, 71),
    # 小節 3: B D5 G4 A4 | 小節 4: B - - -
    (4.0, 0.45, 71), (4.5, 0.45, 74), (5.0, 0.70, 67), (5.75, 0.25, 69),
    (6.0, 1.8, 71),
    # 小節 5: C5 C5 C5 C5 | 小節 6: C5 B B B B
    (8.0, 0.45, 72), (8.5, 0.45, 72), (9.0, 0.70, 72), (9.75, 0.25, 72),
    (10.0, 0.45, 72), (10.5, 0.45, 71), (11.0, 0.45, 71), (11.5, 0.22, 71), (11.75, 0.22, 71),
    # 小節 7: B A A B | 小節 8: A - D5 -
    (12.0, 0.45, 71), (12.5, 0.45, 69), (13.0, 0.45, 69), (13.5, 0.45, 71),
    (14.0, 0.9, 69), (15.0, 0.9, 74),
]

chorus_phrase_B = [
    # 後半句解決回主音 G!
    (0.0, 0.45, 71), (0.5, 0.45, 71), (1.0, 0.9, 71),
    (2.0, 0.45, 71), (2.5, 0.45, 71), (3.0, 0.9, 71),
    (4.0, 0.45, 71), (4.5, 0.45, 74), (5.0, 0.70, 67), (5.75, 0.25, 69),
    (6.0, 1.8, 71),
    (8.0, 0.45, 72), (8.5, 0.45, 72), (9.0, 0.70, 72), (9.75, 0.25, 72),
    (10.0, 0.45, 72), (10.5, 0.45, 71), (11.0, 0.45, 71), (11.5, 0.22, 71), (11.75, 0.22, 71),
    # D5 D5 C5 A4 | G4 - - -
    (12.0, 0.45, 74), (12.5, 0.45, 74), (13.0, 0.45, 72), (13.5, 0.45, 69),
    (14.0, 1.8, 67),
]

# 鋪排兩輪完整時尚副歌 (02.5s ~ 34.5s，共 32 秒) + 輕巧聖誕橋段與壓軸收尾 (34.5s ~ 43.0s)
for base_t, phrase, octave_shift in [(2.5, chorus_phrase_A, 0), (18.5, chorus_phrase_B, 0)]:
    for rel_s, dur, mn in phrase:
        st = base_t + rel_s
        add_bell_note(st, dur, mn + octave_shift, vel=0.21, pan=-0.12)
        # 高八度微亮星點泛音
        add_bell_note(st, dur * 0.6, mn + 12, vel=0.07, pan=0.18)

# 34.5s ~ 38.5s：第 06 位主管高潮過渡句
bridge_notes = [
    (34.5, 0.45, 71), (35.0, 0.45, 74), (35.5, 0.45, 79), (36.0, 0.9, 78),
    (37.0, 0.45, 76), (37.5, 0.45, 74), (38.0, 0.5, 78)
]
for st, dur, mn in bridge_notes:
    add_bell_note(st, dur, mn, vel=0.21, pan=0.05)

# 38.5s ~ 43.0s：第四幕《感恩同行・共創未來》聖誕鈴聲壓軸收尾樂句 (39秒轉收尾，43秒前自然收音！)
finale_melody = [
    (38.5, 0.45, 79), (39.0, 0.45, 79), (39.5, 0.75, 79),
    (40.25, 0.25, 81), (40.5, 0.5, 79), (41.0, 1.6, 83)  # 高音 B5 (Gmaj7 大三度輝煌定格!)
]
for st, dur, mn in finale_melody:
    add_bell_note(st, dur, mn, vel=0.23, pan=0.0)
add_warm_chord(38.5, 2.0, [55, 62, 67, 71, 74], vel=0.085)
add_warm_chord(40.5, 2.3, [43, 55, 62, 66, 71, 74], vel=0.095)  # 溫暖豐滿 Gmaj9 收尾長音

# 和弦與低音進行 (02.5s ~ 38.5s 每 2 秒一小節)
chord_prog = [
    [55, 62, 66, 71],  # Gmaj7
    [55, 62, 67, 71],  # G6
    [52, 59, 64, 67],  # Em7
    [55, 62, 66, 71],  # Gmaj7
    [48, 55, 60, 64],  # Cmaj7
    [55, 62, 67, 71],  # G/B
    [50, 57, 62, 66],  # Dadd9
    [50, 57, 60, 66],  # D7
]
for bar_idx in range(18):
    bar_start = 2.5 + bar_idx * 2.0
    if bar_start >= 38.5:
        break
    ch = chord_prog[bar_idx % len(chord_prog)]
    add_warm_chord(bar_start, 1.9, ch, vel=0.07)
    # 現代時尚秀場節拍：第 1, 3 拍極簡深沉 Kick，第 2, 4 拍清脆 Snap，每半拍輕盈聖誕雪鈴！
    for b in range(4):
        bt = bar_start + b * 0.5
        add_sleigh_bell(bt, vel=0.068, pan=0.22 if b % 2 == 0 else -0.22)
        add_sleigh_bell(bt + 0.25, vel=0.036, pan=-0.15 if b % 2 == 0 else 0.15)
        if b in (0, 2):
            add_kick(bt, vel=0.25)
        else:
            add_crisp_snap(bt, vel=0.10)

# 片尾收尾雪鈴輕響
for bt in [38.5, 39.0, 39.5, 40.0, 40.5, 41.0]:
    add_sleigh_bell(bt, vel=0.065, pan=0.1)
add_kick(38.5, vel=0.26)
add_kick(40.5, vel=0.22)

# 在每一次「大片重點紅色塊移動轉場」精準疊加絲滑過門音效
wipe_times = [2.15, 5.25, 10.75, 16.25, 21.75, 27.25, 32.75, 38.45]
for wt in wipe_times:
    add_colorblock_whoosh(wt, intensity=0.085)

# 最後 0.6 秒平滑收音歸零，確保 43.00s 完全乾淨收束
fade_out_len = int(0.75 * SR)
fade_curve = np.linspace(1.0, 0.0, fade_out_len) ** 1.5
left[-fade_out_len:] *= fade_curve
right[-fade_out_len:] *= fade_curve

# 峰值正規化防爆音
peak = max(np.max(np.abs(left)), np.max(np.abs(right)), 1e-6)
gain = 0.88 / peak
left = np.clip(left * gain, -1.0, 1.0)
right = np.clip(right * gain, -1.0, 1.0)

wav_path = os.path.join(OUT_ASSET_DIR, "christmas_runway_bgm.wav")
with wave.open(wav_path, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    interleaved = np.empty(N_SAMPLES * 2, dtype=np.int16)
    interleaved[0::2] = (left * 32767).astype(np.int16)
    interleaved[1::2] = (right * 32767).astype(np.int16)
    wf.writeframes(interleaved.tobytes())

mp3_path = os.path.join(OUT_ASSET_DIR, "christmas_runway_bgm.mp3")
subprocess.run([
    "ffmpeg", "-y", "-i", wav_path, "-codec:a", "libmp3lame", "-qscale:a", "2", mp3_path
], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
print("成功合成 43 秒時尚秀場版聖誕鈴聲配樂:", mp3_path)
