# -*- coding: utf-8 -*-
"""
合成 52.00 秒「2026 AVer 耶誕活動開場影片」完整立體聲配樂：
- 00.00s ~ 03.00s：「聖誕活動即將開始」Opening 開場幕（晶瑩聖誕雪鈴暖場 + 璀璨風鈴泛音 + 02.70s 轉場過門音效）
- 03.00s ~ 52.00s：無縫銜接時尚秀場版《聖誕鈴聲 Jingle Bells》主體配樂、3 小節節慶高潮延伸過門（配合每位長官 6.50 秒停留）與全部 8 道精準切幕音效
"""

import os
import math
import wave
import subprocess
import numpy as np

WORKSPACE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_ASSET_DIR = os.path.join(WORKSPACE_DIR, "public", "assets", "opening")
os.makedirs(OUT_ASSET_DIR, exist_ok=True)

SR = 44100
OPENING_OFFSET = 3.0
DURATION = 52.5 + OPENING_OFFSET  # 55.50 秒（第 2 位郭昱廷 10.00s，其餘 5 位 6.50s + 前後片頭尾）
N_SAMPLES = int(SR * DURATION)

left = np.zeros(N_SAMPLES, dtype=np.float64)
right = np.zeros(N_SAMPLES, dtype=np.float64)

def midi_to_freq(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))

def add_bell_note(start_s, dur_s, midi_note, vel=0.22, pan=0.0):
    i0 = int(start_s * SR)
    i1 = min(N_SAMPLES, int((start_s + dur_s + 0.45) * SR))
    if i0 >= N_SAMPLES or i1 <= i0:
        return
    lt = np.arange(i1 - i0) / SR
    f = midi_to_freq(midi_note)
    env = np.exp(-lt * 3.8) * (1.0 - np.exp(-lt * 140.0))
    env_shine = np.exp(-lt * 11.0) * (1.0 - np.exp(-lt * 220.0))
    sig = (
        0.72 * np.sin(2 * np.pi * f * lt) * env +
        0.21 * np.sin(2 * np.pi * f * 2.0 * lt) * env +
        0.09 * np.sin(2 * np.pi * f * 3.0 * lt) * env_shine +
        0.03 * np.sin(2 * np.pi * f * 4.02 * lt) * env_shine
    ) * vel
    l_gain = math.sqrt(0.5 * (1.0 - pan))
    r_gain = math.sqrt(0.5 * (1.0 + pan))
    left[i0:i1] += sig * l_gain
    right[i0:i1] += sig * r_gain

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

rng = np.random.default_rng(20261225)
def add_sleigh_bell(start_s, vel=0.065, pan=0.15):
    dur = 0.22
    i0 = int(start_s * SR)
    i1 = min(N_SAMPLES, int((start_s + dur) * SR))
    if i0 >= N_SAMPLES or i1 <= i0:
        return
    lt = np.arange(i1 - i0) / SR
    env = (np.exp(-lt * 26.0) + 0.45 * np.exp(-np.maximum(0, lt - 0.028) * 32.0)) * (1.0 - np.exp(-lt * 300.0))
    raw_noise = rng.standard_normal(i1 - i0)
    # 柔化超高頻避免大廳喇叭尖銳刺耳
    noise = np.convolve(raw_noise, np.ones(4) / 4.0, mode="same")
    shimmer = (
        np.sin(2 * np.pi * 3680 * lt) +
        0.72 * np.sin(2 * np.pi * 4850 * lt) +
        0.48 * np.sin(2 * np.pi * 5920 * lt) +
        0.22 * np.sin(2 * np.pi * 6980 * lt)
    ) * 0.30
    sig = (noise * 0.24 + shimmer) * env * vel
    left[i0:i1] += sig * math.sqrt(0.5 * (1.0 - pan))
    right[i0:i1] += sig * math.sqrt(0.5 * (1.0 + pan))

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

def add_crisp_snap(start_s, vel=0.095):
    dur = 0.09
    i0 = int(start_s * SR)
    i1 = min(N_SAMPLES, int((start_s + dur) * SR))
    if i0 >= N_SAMPLES or i1 <= i0:
        return
    lt = np.arange(i1 - i0) / SR
    # 加入 3ms 柔順起音與平滑濾波，徹底消滅裸白噪音瞬態 Click 爆音！
    env = (1.0 - np.exp(-lt * 650.0)) * np.exp(-lt * 48.0)
    raw = rng.standard_normal(i1 - i0)
    smooth = np.convolve(raw, np.ones(5) / 5.0, mode="same")
    sig = (smooth * 0.45 + np.sin(2 * np.pi * 2150 * lt) * 0.42) * env * vel
    left[i0:i1] += sig * 0.92
    right[i0:i1] += sig * 1.05

def add_colorblock_whoosh(center_s, intensity=0.09):
    i0 = max(0, int((center_s - 0.24) * SR))
    i1 = min(N_SAMPLES, int((center_s + 0.24) * SR))
    if i1 <= i0:
        return
    lt = np.linspace(-1.0, 1.0, i1 - i0)
    env = np.exp(-(lt ** 2) * 5.5) * intensity
    raw = rng.standard_normal(i1 - i0)
    kernel = np.ones(18) / 18.0
    smooth_noise = np.convolve(raw, kernel, mode="same")
    pan_curve = np.clip(lt, -0.8, 0.8)
    left[i0:i1] += smooth_noise * env * np.sqrt(0.5 * (1.0 - pan_curve))
    right[i0:i1] += smooth_noise * env * np.sqrt(0.5 * (1.0 + pan_curve))

# ---------------------------------------------------------
# 0.00s ~ 3.00s：「聖誕活動即將開始」Opening 隆重晶瑩開場序奏
# ---------------------------------------------------------
add_warm_chord(0.05, 2.75, [43, 55, 62, 66, 71, 74], vel=0.068)  # 溫暖大氣 Gmaj9 迎賓和弦
opening_chimes = [
    (0.12, 0.7, 74, -0.25),
    (0.45, 0.7, 78, 0.20),
    (0.80, 0.8, 83, -0.15),
    (1.20, 0.9, 86, 0.25),
    (1.65, 0.8, 83, -0.10),
    (2.05, 0.9, 79, 0.15),
]
for st, dur, mn, pn in opening_chimes:
    add_bell_note(st, dur, mn, vel=0.15, pan=pn)
for sb_t in [0.15, 0.65, 1.15, 1.65, 2.15, 2.55]:
    add_sleigh_bell(sb_t, vel=0.052, pan=0.2 if int(sb_t * 2) % 2 == 0 else -0.2)
add_colorblock_whoosh(2.72, intensity=0.09)

# ---------------------------------------------------------
# 3.00s ~ 52.00s：52 秒正片配樂完整平移 +3.00s（新增 3 小節歡樂高潮變奏過門，完美銜接 47.50s 壓軸終曲）
# ---------------------------------------------------------
OFF = OPENING_OFFSET

intro_arp = [(0.10, 67), (0.35, 71), (0.60, 74), (0.85, 78), (1.10, 79), (1.35, 83), (1.60, 86)]
for st, mn in intro_arp:
    add_bell_note(OFF + st, 0.4, mn, vel=0.16, pan=(mn - 76) * 0.03)
add_warm_chord(OFF + 0.0, 2.2, [55, 62, 66, 71], vel=0.065)

chorus_phrase_A = [
    (0.0, 0.45, 71), (0.5, 0.45, 71), (1.0, 0.9, 71),
    (2.0, 0.45, 71), (2.5, 0.45, 71), (3.0, 0.9, 71),
    (4.0, 0.45, 71), (4.5, 0.45, 74), (5.0, 0.70, 67), (5.75, 0.25, 69),
    (6.0, 1.8, 71),
    (8.0, 0.45, 72), (8.5, 0.45, 72), (9.0, 0.70, 72), (9.75, 0.25, 72),
    (10.0, 0.45, 72), (10.5, 0.45, 71), (11.0, 0.45, 71), (11.5, 0.22, 71), (11.75, 0.22, 71),
    (12.0, 0.45, 71), (12.5, 0.45, 69), (13.0, 0.45, 69), (13.5, 0.45, 71),
    (14.0, 0.9, 69), (15.0, 0.9, 74),
]

chorus_phrase_B = [
    (0.0, 0.45, 71), (0.5, 0.45, 71), (1.0, 0.9, 71),
    (2.0, 0.45, 71), (2.5, 0.45, 71), (3.0, 0.9, 71),
    (4.0, 0.45, 71), (4.5, 0.45, 74), (5.0, 0.70, 67), (5.75, 0.25, 69),
    (6.0, 1.8, 71),
    (8.0, 0.45, 72), (8.5, 0.45, 72), (9.0, 0.70, 72), (9.75, 0.25, 72),
    (10.0, 0.45, 72), (10.5, 0.45, 71), (11.0, 0.45, 71), (11.5, 0.22, 71), (11.75, 0.22, 71),
    (12.0, 0.45, 74), (12.5, 0.45, 74), (13.0, 0.45, 72), (13.5, 0.45, 69),
    (14.0, 1.8, 67),
]

for base_t, phrase, octave_shift in [(OFF + 2.5, chorus_phrase_A, 0), (OFF + 18.5, chorus_phrase_B, 0)]:
    for rel_s, dur, mn in phrase:
        st = base_t + rel_s
        add_bell_note(st, dur, mn + octave_shift, vel=0.21, pan=-0.12)
        add_bell_note(st, dur * 0.6, mn + 12, vel=0.055, pan=0.18)

# 新增 4.75 小節歡慶高潮變奏過門（rel 34.5s ~ 44.0s，對應第 2 位延長至 10.00s）
extension_notes = [
    # Bar 16 (34.5..36.5, Gmaj7)
    (34.5, 0.45, 71), (35.0, 0.45, 74), (35.5, 0.45, 79), (36.0, 0.45, 78),
    # Bar 17 (36.5..38.5, Cmaj7)
    (36.5, 0.45, 76), (37.0, 0.45, 79), (37.5, 0.45, 76), (38.0, 0.45, 72),
    # Bar 18 (38.5..40.5, Em7)
    (38.5, 0.45, 74), (39.0, 0.45, 71), (39.5, 0.45, 76), (40.0, 0.45, 74),
    # Bar 19 (40.5..42.5, Gmaj7 延伸 2.0s)
    (40.5, 0.45, 71), (41.0, 0.45, 74), (41.5, 0.45, 79), (42.0, 0.45, 78),
    # Extra 1.5s lift (42.5..44.0, Am7 -> D7)
    (42.5, 0.45, 72), (43.0, 0.45, 74), (43.5, 0.45, 76),
]
for st, dur, mn in extension_notes:
    add_bell_note(OFF + st, dur, mn, vel=0.20, pan=-0.08)
    add_bell_note(OFF + st, dur * 0.55, mn + 12, vel=0.045, pan=0.16)

# 原 2 小節收尾過門 Bridge 順移至 rel 44.0s ~ 48.0s（Gmaj7 -> D7 圓滿匯入壓軸終曲）
bridge_notes = [
    (44.0, 0.45, 71), (44.5, 0.45, 74), (45.0, 0.45, 79), (45.5, 0.9, 78),
    (46.5, 0.45, 76), (47.0, 0.45, 74), (47.5, 0.5, 78),
]
for st, dur, mn in bridge_notes:
    add_bell_note(OFF + st, dur, mn, vel=0.21, pan=0.05)

# 壓軸終曲 Finale Melody 準時於 rel 48.0s（絕對 51.00s）切入
finale_melody = [
    (48.0, 0.45, 79), (48.5, 0.45, 79), (49.0, 0.75, 79),
    (49.75, 0.25, 81), (50.0, 0.5, 79), (50.5, 1.6, 83),
]
for st, dur, mn in finale_melody:
    add_bell_note(OFF + st, dur, mn, vel=0.23, pan=0.0)
add_warm_chord(OFF + 48.0, 2.0, [55, 62, 67, 71, 74], vel=0.085)
add_warm_chord(OFF + 50.0, 2.3, [43, 55, 62, 66, 71, 74], vel=0.095)

# 逐小節精準配置 21 小節和弦（bar 0..20，覆蓋 rel 2.5s ~ 44.5s）
chord_table_21 = [
    # Phrase A (bar 0..7)
    [55, 62, 66, 71],  # 0: Gmaj7
    [55, 62, 67, 71],  # 1: G
    [55, 62, 67, 71],  # 2: G
    [52, 59, 64, 67],  # 3: Em7
    [48, 55, 60, 64],  # 4: C
    [55, 62, 67, 71],  # 5: G
    [45, 57, 61, 64],  # 6: A7
    [50, 57, 60, 66],  # 7: D7
    # Phrase B (bar 8..15)
    [55, 62, 66, 71],  # 8: Gmaj7
    [55, 62, 67, 71],  # 9: G
    [55, 62, 67, 71],  # 10: G
    [52, 59, 64, 67],  # 11: Em7
    [48, 55, 60, 64],  # 12: C
    [55, 62, 67, 71],  # 13: G
    [50, 57, 60, 66],  # 14: D7
    [55, 62, 67, 71],  # 15: G
    # Extension 4 bars (bar 16..19)
    [55, 62, 66, 71],  # 16: Gmaj7
    [48, 55, 60, 64],  # 17: Cmaj7
    [52, 59, 64, 67],  # 18: Em7
    [55, 62, 66, 71],  # 19: Gmaj7
]
for bar_idx in range(20):
    bar_start = OFF + 2.5 + bar_idx * 2.0
    ch = chord_table_21[bar_idx]
    add_warm_chord(bar_start, 1.9, ch, vel=0.07)
    for b in range(4):
        bt = bar_start + b * 0.5
        add_sleigh_bell(bt, vel=0.062, pan=0.22 if b % 2 == 0 else -0.22)
        add_sleigh_bell(bt + 0.25, vel=0.032, pan=-0.15 if b % 2 == 0 else 0.15)
        if b in (0, 2):
            add_kick(bt, vel=0.25)
        else:
            add_crisp_snap(bt, vel=0.095)

# 1.5s 過門連接 (rel 42.5..44.0) + Bridge 2 bars (rel 44.0..48.0)
add_warm_chord(OFF + 42.5, 1.45, [45, 57, 60, 64], vel=0.07)
for b in range(3):
    bt = OFF + 42.5 + b * 0.5
    add_sleigh_bell(bt, vel=0.062, pan=0.2 if b % 2 == 0 else -0.2)
    add_sleigh_bell(bt + 0.25, vel=0.032, pan=-0.15 if b % 2 == 0 else 0.15)
    if b in (0, 2):
        add_kick(bt, vel=0.25)
    else:
        add_crisp_snap(bt, vel=0.095)

for idx_b, ch in enumerate([[55, 62, 66, 71], [50, 57, 60, 66]]):
    bar_start = OFF + 44.0 + idx_b * 2.0
    add_warm_chord(bar_start, 1.9, ch, vel=0.07)
    for b in range(4):
        bt = bar_start + b * 0.5
        add_sleigh_bell(bt, vel=0.062, pan=0.22 if b % 2 == 0 else -0.22)
        add_sleigh_bell(bt + 0.25, vel=0.032, pan=-0.15 if b % 2 == 0 else 0.15)
        if b in (0, 2):
            add_kick(bt, vel=0.25)
        else:
            add_crisp_snap(bt, vel=0.095)

for bt in [48.0, 48.5, 49.0, 49.5, 50.0, 50.5]:
    add_sleigh_bell(OFF + bt, vel=0.058, pan=0.1)
add_kick(OFF + 48.0, vel=0.26)
add_kick(OFF + 50.0, vel=0.22)

# 全部 8 道切幕轉場音效精準對位新時間軸（第 2 位郭昱廷 10.00s，其餘 5 位 6.50s）
wipe_times = [2.15, 5.25, 11.75, 21.75, 28.25, 34.75, 41.25, 47.95]
for wt in wipe_times:
    add_colorblock_whoosh(OFF + wt, intensity=0.085)

fade_out_len = int(0.85 * SR)
fade_curve = np.linspace(1.0, 0.0, fade_out_len) ** 1.5
left[-fade_out_len:] *= fade_curve
right[-fade_out_len:] *= fade_curve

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
    "ffmpeg", "-y", "-loglevel", "error", "-i", wav_path, "-codec:a", "libmp3lame", "-qscale:a", "2", mp3_path
], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
print("成功合成 52.00 秒完整開場與聖誕鈴聲配樂:", mp3_path)
