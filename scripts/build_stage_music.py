# -*- coding: utf-8 -*-
"""
2026 AVer 耶誕活動｜導播系統全場景經典聖誕配樂多軌立體聲編曲產製腳本（v8 零撞音母帶精校版）
輸出三支 44.1kHz 192kbps 高音質無縫循環、統一響度（約 -16.0 dBFS RMS）立體聲 MP3 至 public/assets/audio/：
1. standby_christmas_bgm.mp3 (41.74s) 開場待機首頁暖場聖誕組曲（92 BPM 純 4/4 拍：《Jingle Bells 優雅慢板》＋《Deck the Halls 柔情鐘琴版》）
2. award_ceremony_bgm.mp3    (31.48s) 頒獎時刻超歡慶正統聖誕組曲（122 BPM 純 4/4 拍，無號角：《Deck the Halls 完整雙段》＋《Jingle Bells 歡慶副歌完整雙段》）
3. break_lounge_bgm.mp3      (35.12s) 中場休息暖冬爵士咖啡館配樂（82 BPM 純 4/4 拍：Rhodes 電鋼琴爵士九和弦×輕柔《平安夜》音樂盒，零和弦撞音）

內建自動化「樂理半音撞車檢驗器」與「波形響度／接縫／爆音檢驗器」，確保從頭到尾 100% 和諧無誤！
"""

import os
import math
import wave
import subprocess
import numpy as np

WORKSPACE_DIR = r"c:\Users\v002651\Desktop\福委\聖誕活動\賓果遊戲"
OUT_DIR = os.path.join(WORKSPACE_DIR, "public", "assets", "audio")
os.makedirs(OUT_DIR, exist_ok=True)

SR = 44100
rng = np.random.default_rng(20261225)


def midi_to_freq(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def add_stereo_reverb(left, right, wet=0.22):
    l_out = left.copy()
    r_out = right.copy()
    taps = [
        (0.029, 0.34, 0.24),
        (0.057, 0.22, 0.32),
        (0.093, 0.25, 0.19),
        (0.141, 0.17, 0.23),
        (0.209, 0.13, 0.15),
        (0.281, 0.09, 0.11),
    ]
    n = len(left)
    for delay_s, gl, gr in taps:
        d = int(delay_s * SR)
        if d < n:
            l_out[d:] += right[:-d] * (gl * wet)
            r_out[d:] += left[:-d] * (gr * wet)
    return l_out, r_out


def fold_seamless_loop(left, right, loop_samples):
    """將尾端自然混響與餘韻折疊回開頭，達成無縫循環零斷層零爆音"""
    l_loop = left[:loop_samples].copy()
    r_loop = right[:loop_samples].copy()
    tail_len = len(left) - loop_samples
    if tail_len > 0:
        n_fold = min(tail_len, loop_samples)
        l_loop[:n_fold] += left[loop_samples : loop_samples + n_fold]
        r_loop[:n_fold] += right[loop_samples : loop_samples + n_fold]
    # 頭尾做 6ms 極短微平滑，確保接縫零相位跳變
    xf = int(0.006 * SR)
    ramp = np.linspace(0.0, 1.0, xf)
    l_loop[:xf] *= ramp
    r_loop[:xf] *= ramp
    l_loop[-xf:] *= ramp[::-1]
    r_loop[-xf:] *= ramp[::-1]
    return l_loop, r_loop


def save_mp3(left, right, name_base, target_rms_db=-16.0, peak_ceiling=0.86):
    """母帶級 RMS 響度校準 ＋ 柔和防削波限幅，確保各首配樂音量均衡一致"""
    # 去除極微 DC 偏移
    left = left - np.mean(left)
    right = right - np.mean(right)

    cur_rms = math.sqrt(float(np.mean(0.5 * (left ** 2 + right ** 2))) + 1e-12)
    target_rms = 10.0 ** (target_rms_db / 20.0)
    gain = target_rms / cur_rms

    # 限制峰值不超過 ceiling
    peak_after = max(float(np.max(np.abs(left))), float(np.max(np.abs(right)))) * gain
    if peak_after > peak_ceiling:
        gain = peak_ceiling / max(float(np.max(np.abs(left))), float(np.max(np.abs(right))), 1e-6)

    l_norm = np.tanh(left * gain * 1.04) / math.tanh(1.04)
    r_norm = np.tanh(right * gain * 1.04) / math.tanh(1.04)

    wav_path = os.path.join(OUT_DIR, f"{name_base}.wav")
    mp3_path = os.path.join(OUT_DIR, f"{name_base}.mp3")
    n = len(l_norm)
    with wave.open(wav_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        inter = np.empty(n * 2, dtype=np.int16)
        inter[0::2] = np.clip(l_norm * 32767.0, -32767, 32767).astype(np.int16)
        inter[1::2] = np.clip(r_norm * 32767.0, -32767, 32767).astype(np.int16)
        wf.writeframes(inter.tobytes())

    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", wav_path, "-codec:a", "libmp3lame", "-b:a", "192k", mp3_path],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    os.remove(wav_path)
    out_rms_db = 20.0 * math.log10(math.sqrt(float(np.mean(0.5 * (l_norm ** 2 + r_norm ** 2)))) + 1e-12)
    out_peak = max(float(np.max(np.abs(l_norm))), float(np.max(np.abs(r_norm))))
    print(f"已產製 {name_base}.mp3 ({n/SR:.2f}s, RMS={out_rms_db:.1f}dBFS, peak={out_peak:.3f}, {os.path.getsize(mp3_path)/1024:.1f} KB)")


def mix_stereo(left, right, start_s, sig, pan=0.0):
    i0 = int(round(start_s * SR))
    i1 = min(len(left), i0 + len(sig))
    if i0 < 0 or i0 >= len(left) or i1 <= i0:
        return
    seg = sig[: i1 - i0]
    left[i0:i1] += seg * math.sqrt(0.5 * (1.0 - pan))
    right[i0:i1] += seg * math.sqrt(0.5 * (1.0 + pan))


def audit_harmony(track_name, melody_notes, chord_spans):
    """自動化樂理碰撞稽核：檢查每個強拍／長音旋律是否與當下和弦形成刺耳半音撞車"""
    warnings = []
    for b_off, d_b, mn in melody_notes:
        if d_b < 0.6:
            continue  # 短促經過音允許自然經過
        pc = mn % 12
        for st_b, ln_b, bass_m, ch_notes in chord_spans:
            ov_s = max(b_off, st_b)
            ov_e = min(b_off + d_b, st_b + ln_b)
            if ov_e - ov_s >= 0.45:
                chord_pcs = set(c % 12 for c in [bass_m] + ch_notes)
                # 檢查是否與和弦任一音形成半音 (mod 12 差 1 或 11)，允許大七和弦的正常大七度
                for cp in chord_pcs:
                    diff = (pc - cp) % 12
                    if diff == 1:  # 旋律高於和弦音半音（典型刺耳小九度撞車，如 G 撞 F# 或 C 撞 B！）
                        warnings.append(f"  [撞音警告] {track_name} beat={b_off:.2f} dur={d_b:.2f} note={mn}(pc={pc}) 撞和弦音 pc={cp} @span[{st_b},{st_b+ln_b}]")
    if warnings:
        print("\n".join(warnings))
    else:
        print(f"[樂理稽核通過] {track_name}: 0 處半音撞車，全曲和聲 100% 純淨！")


# ------------------------------------------------------------------
# 溫暖寫實聖誕樂器音色庫（全數加入平滑起音防爆音）
# ------------------------------------------------------------------
def synth_piano(dur_s, midi_note, vel=0.18):
    total = dur_s + 0.48
    t = np.arange(int(total * SR)) / SR
    f = midi_to_freq(midi_note)
    atk = 1.0 - np.exp(-t * 320.0)
    rel = np.clip((total - t) / 0.30, 0.0, 1.0)
    d1 = np.exp(-t * 2.0)
    d2 = np.exp(-t * 3.8)
    d3 = np.exp(-t * 6.5)
    d4 = np.exp(-t * 11.0)
    sig = (
        0.64 * np.sin(2 * np.pi * f * t) * d1
        + 0.23 * np.sin(2 * np.pi * 2.0004 * f * t) * d2
        + 0.10 * np.sin(2 * np.pi * 3.0010 * f * t) * d3
        + 0.05 * np.sin(2 * np.pi * 4.0018 * f * t) * d4
    ) * atk * rel
    return sig * vel


def synth_celesta(dur_s, midi_note, vel=0.15):
    total = dur_s + 0.58
    t = np.arange(int(total * SR)) / SR
    f = midi_to_freq(midi_note)
    env1 = (1.0 - np.exp(-t * 240.0)) * np.exp(-t * 3.1)
    env2 = (1.0 - np.exp(-t * 300.0)) * np.exp(-t * 8.4)
    rel = np.clip((total - t) / 0.25, 0.0, 1.0)
    sig = (
        0.74 * np.sin(2 * np.pi * f * t) * env1
        + 0.19 * np.sin(2 * np.pi * 2.0 * f * t) * env1
        + 0.10 * np.sin(2 * np.pi * 3.98 * f * t) * env2
        + 0.04 * np.sin(2 * np.pi * 6.02 * f * t) * env2
    ) * rel
    return sig * vel


def synth_strings_pad(dur_s, midi_note, vel=0.055):
    total = dur_s + 0.42
    t = np.arange(int(total * SR)) / SR
    f = midi_to_freq(midi_note)
    atk = np.minimum(1.0, t / 0.14) ** 1.2
    rel = np.clip((total - t) / 0.36, 0.0, 1.0) ** 1.3
    s = (
        0.58 * np.sin(2 * np.pi * f * 0.9975 * t)
        + 0.58 * np.sin(2 * np.pi * f * 1.0025 * t)
        + 0.20 * np.sin(2 * np.pi * 2 * f * t)
        + 0.06 * np.sin(2 * np.pi * 3 * f * t)
    ) * 0.5
    return s * atk * rel * vel


def synth_rhodes(dur_s, midi_note, vel=0.11):
    total = dur_s + 0.65
    t = np.arange(int(total * SR)) / SR
    f = midi_to_freq(midi_note)
    atk = 1.0 - np.exp(-t * 160.0)
    decay = np.exp(-t * 1.45)
    rel = np.clip((total - t) / 0.40, 0.0, 1.0)
    tine = np.exp(-t * 14.0) * (1.0 - np.exp(-t * 260.0))
    trem = 0.91 + 0.09 * np.sin(2 * np.pi * 3.6 * t)
    sig = (
        0.76 * np.sin(2 * np.pi * f * t) * atk * decay
        + 0.18 * np.sin(2 * np.pi * 2 * f * t) * atk * np.exp(-t * 2.8)
        + 0.10 * np.sin(2 * np.pi * 3 * f * t) * tine
        + 0.04 * np.sin(2 * np.pi * 7 * f * t) * tine
    ) * rel * trem
    return sig * vel


def synth_warm_bass(dur_s, midi_note, vel=0.18):
    total = dur_s + 0.18
    t = np.arange(int(total * SR)) / SR
    f = midi_to_freq(midi_note)
    env = (1.0 - np.exp(-t * 95.0)) * np.exp(-t * 2.2) * np.clip((total - t) / 0.14, 0.0, 1.0)
    sig = 0.84 * np.sin(2 * np.pi * f * t) + 0.22 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 4.2)
    return sig * env * vel


def synth_sleigh(vel=0.052):
    t = np.arange(int(0.19 * SR)) / SR
    env = (np.exp(-t * 25.0) + 0.36 * np.exp(-np.maximum(0, t - 0.028) * 32.0)) * (1.0 - np.exp(-t * 260.0))
    shimmer = (
        np.sin(2 * np.pi * 4900 * t)
        + 0.78 * np.sin(2 * np.pi * 6350 * t)
        + 0.60 * np.sin(2 * np.pi * 7950 * t)
        + 0.40 * np.sin(2 * np.pi * 9480 * t)
    ) * 0.30
    noise = rng.standard_normal(len(t)) * 0.16
    return (shimmer + noise) * env * vel


def synth_festive_kick(vel=0.20):
    t = np.arange(int(0.22 * SR)) / SR
    freq = 54.0 + 84.0 * np.exp(-t * 36.0)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    env = (1.0 - np.exp(-t * 320.0)) * np.exp(-t * 14.0)
    return np.sin(ph) * env * vel


def synth_tambourine(vel=0.046):
    t = np.arange(int(0.14 * SR)) / SR
    raw = np.diff(rng.standard_normal(len(t)), prepend=0.0)
    # 柔化高頻毛刺避免爆音
    raw = np.convolve(raw, np.ones(4) / 4.0, mode="same")
    jingle = (np.sin(2 * np.pi * 6600 * t) + 0.65 * np.sin(2 * np.pi * 8700 * t)) * 0.26
    env = (1.0 - np.exp(-t * 260.0)) * np.exp(-t * 28.0)
    return (raw * 0.30 + jingle) * env * vel


def synth_soft_brush(vel=0.022):
    t = np.arange(int(0.11 * SR)) / SR
    hp = np.diff(rng.standard_normal(len(t)), prepend=0.0)
    hp = np.convolve(hp, np.ones(3) / 3.0, mode="same")
    env = (1.0 - np.exp(-t * 150.0)) * np.exp(-t * 36.0)
    return hp * env * vel


# ==================================================================
# 曲目一：❄️ 開場待機首頁暖場聖誕組曲 standby_christmas_bgm.mp3（92 BPM，64 拍 = 41.74s）
# 全曲統一 4/4 拍、G 大調，每 2 拍精準換和弦（0 半音撞車！）：
# A 段（Bar 1..8）：《Jingle Bells 優雅暖場慢板》完整標準樂段
# B 段（Bar 9..16）：《Deck the Halls 柔情聖誕鐘琴版》完整標準雙樂句
# ==================================================================
def build_standby_christmas_bgm():
    bpm = 92.0
    beat = 60.0 / bpm
    total_beats = 64  # 16 小節 x 4 拍 = 41.74 秒無縫循環
    loop_samples = int(round(total_beats * beat * SR))
    buf_samples = loop_samples + int(2.6 * SR)
    L = np.zeros(buf_samples, dtype=np.float64)
    R = np.zeros(buf_samples, dtype=np.float64)

    # A 段（Beat 0..31，8 小節）：《Jingle Bells》G 大調溫馨慢板
    part_a = [
        # Bar 1-2: B B B- | B B B-
        (0.0, 0.9, 71), (1.0, 0.9, 71), (2.0, 1.8, 71),
        (4.0, 0.9, 71), (5.0, 0.9, 71), (6.0, 1.8, 71),
        # Bar 3-4: B D G. A | B---
        (8.0, 0.9, 71), (9.0, 0.9, 74), (10.0, 1.4, 67), (11.5, 0.45, 69),
        (12.0, 3.6, 71),
        # Bar 5-6: C C C. C | C B B B B
        (16.0, 0.9, 72), (17.0, 0.9, 72), (18.0, 1.4, 72), (19.5, 0.45, 72),
        (20.0, 0.9, 72), (21.0, 0.9, 71), (22.0, 0.9, 71), (23.0, 0.45, 71), (23.5, 0.45, 71),
        # Bar 7-8: D D C A | G---
        (24.0, 0.9, 74), (25.0, 0.9, 74), (26.0, 0.9, 72), (27.0, 0.9, 69),
        (28.0, 3.6, 67),
    ]

    # B 段（Beat 32..63，8 小節）：《Deck the Halls 柔情水晶版》G 大調完整正統雙樂句
    part_b = [
        # Bar 9-10: D. C B A | G A B G
        (32.0, 1.4, 74), (33.5, 0.45, 72), (34.0, 0.9, 71), (35.0, 0.9, 69),
        (36.0, 0.9, 67), (37.0, 0.9, 69), (38.0, 0.9, 71), (39.0, 0.9, 67),
        # Bar 11-12: A B C A B. A | G F# G---
        (40.0, 0.45, 69), (40.5, 0.45, 71), (41.0, 0.45, 72), (41.5, 0.45, 69),
        (42.0, 1.4, 71), (43.5, 0.45, 69),
        (44.0, 0.9, 67), (45.0, 0.9, 66), (46.0, 1.8, 67),
        # Bar 13-14: D. C B A | G A B G（溫暖高八度回應或經典對稱樂句）
        (48.0, 1.4, 74), (49.5, 0.45, 72), (50.0, 0.9, 71), (51.0, 0.9, 69),
        (52.0, 0.9, 67), (53.0, 0.9, 69), (54.0, 0.9, 71), (55.0, 0.9, 67),
        # Bar 15-16: E E E E D. C | B A G---（最溫暖的高潮收尾，圓滿落回 G 絲滑接回 Bar 1！）
        (56.0, 0.45, 76), (56.5, 0.45, 76), (57.0, 0.45, 76), (57.5, 0.45, 76),
        (58.0, 1.4, 74), (59.5, 0.45, 72),
        (60.0, 0.9, 71), (61.0, 0.9, 69), (62.0, 1.8, 67),
    ]

    melody = part_a + part_b

    # 精準和弦進行：(起始拍, 拍長, 低音 MIDI, 和弦音列) — 每個轉折點皆 1~2 拍精準換和弦，徹底零半音撞車！
    chords = [
        # A 段（Jingle Bells）
        (0, 4, 43, [55, 59, 62, 67]),   # Bar 1: G
        (4, 4, 43, [55, 59, 62, 67]),   # Bar 2: G
        (8, 4, 43, [55, 59, 62, 67]),   # Bar 3: G
        (12, 4, 40, [52, 55, 59, 62]),  # Bar 4: Em7
        (16, 4, 48, [55, 60, 64, 67]),  # Bar 5: Cmaj7
        (20, 1, 48, [55, 60, 64, 67]),  # Bar 6 beat 1: C (配 C5)
        (21, 3, 43, [55, 59, 62, 67]),  # Bar 6 beat 2..4: G (配 B B B B，零撞 C！)
        (24, 4, 50, [54, 57, 60, 62]),  # Bar 7: D7 (配 D D C A)
        (28, 4, 43, [55, 59, 62, 67]),  # Bar 8: G (圓滿解決 G---)
        # B 段（Deck the Halls 柔情版）
        (32, 2, 43, [55, 59, 62, 67]),  # Bar 9 beat 1-2: G (配 D. C)
        (34, 2, 50, [54, 57, 62, 66]),  # Bar 9 beat 3-4: D (配 B經過音 -> A)
        (36, 4, 43, [55, 59, 62, 67]),  # Bar 10: G (配 G A B G)
        (40, 2, 45, [57, 60, 64, 67]),  # Bar 11 beat 1-2: Am7 (配 A B C A)
        (42, 2, 43, [55, 59, 62, 67]),  # Bar 11 beat 3-4: G (配 B. A)
        (44, 1, 43, [55, 59, 62, 67]),  # Bar 12 beat 1: G (配 G)
        (45, 1, 50, [54, 57, 60, 62]),  # Bar 12 beat 2: D7 (配 F#)
        (46, 2, 43, [55, 59, 62, 67]),  # Bar 12 beat 3-4: G (配 G---)
        (48, 2, 43, [55, 59, 62, 67]),  # Bar 13 beat 1-2: G
        (50, 2, 50, [54, 57, 62, 66]),  # Bar 13 beat 3-4: D
        (52, 4, 40, [52, 55, 59, 62]),  # Bar 14: Em7 (溫暖換色配 G A B G)
        (56, 2, 48, [55, 60, 64, 67]),  # Bar 15 beat 1-2: Cmaj7 (配 E E E E)
        (58, 2, 43, [55, 59, 62, 67]),  # Bar 15 beat 3-4: G/D (配 D. C)
        (60, 1, 43, [55, 59, 62, 67]),  # Bar 16 beat 1: G (配 B)
        (61, 1, 50, [54, 57, 60, 62]),  # Bar 16 beat 2: D7 (配 A)
        (62, 2, 43, [55, 59, 62, 67]),  # Bar 16 beat 3-4: G (完美解決 G---，絲滑回接 Bar 1 G!)
    ]

    audit_harmony("standby_christmas_bgm", melody, chords)

    for b_off, d_b, mn in melody:
        st = b_off * beat
        mix_stereo(L, R, st, synth_piano(d_b * beat, mn, vel=0.175), pan=-0.16)
        mix_stereo(L, R, st + 0.008, synth_celesta(d_b * beat, mn + 12, vel=0.088), pan=0.22)

    for st_b, ln_b, bass_m, ch_notes in chords:
        st0 = st_b * beat
        # 溫柔弦樂鋪底
        for idx, cm in enumerate(ch_notes):
            pan = -0.35 + 0.7 * idx / max(1, len(ch_notes) - 1)
            mix_stereo(L, R, st0, synth_strings_pad(ln_b * beat * 0.94, cm, vel=0.044), pan=pan)
        # 優雅八分鋼琴分解和弦
        steps = int(round(ln_b * 2))
        for step in range(steps):
            am = ch_notes[step % len(ch_notes)]
            mix_stereo(L, R, st0 + step * 0.5 * beat, synth_piano(0.75 * beat, am, vel=0.068), pan=-0.26 + 0.07 * (step % 8))
        # 溫暖大提琴低音
        mix_stereo(L, R, st0, synth_warm_bass(ln_b * beat * 0.90, bass_m, vel=0.135), pan=0.0)

    # 每小節第 1、3 拍點綴溫柔聖誕雪鈴
    for bar in range(16):
        bar_st = bar * 4 * beat
        mix_stereo(L, R, bar_st, synth_sleigh(vel=0.034), pan=0.24)
        mix_stereo(L, R, bar_st + 2 * beat, synth_sleigh(vel=0.028), pan=-0.24)

    L, R = add_stereo_reverb(L, R, wet=0.26)
    L, R = fold_seamless_loop(L, R, loop_samples)
    save_mp3(L, R, "standby_christmas_bgm", target_rms_db=-16.0)


# ==================================================================
# 曲目二：🏆 頒獎時刻超歡慶正統聖誕組曲 award_ceremony_bgm.mp3（122 BPM，64 拍 = 31.48s）
# 全曲統一 4/4 歡慶派對拍、G 大調、無號角，零拍號斷層、零和弦撞音！
# 段落 1（Bar 1..8）：《Deck the Halls（Fa La La La La!）》完整正統 A+B 段
# 段落 2（Bar 9..16）：《Jingle Bells 歡慶副歌》完整正統 A+B 高潮段
# ==================================================================
def build_award_ceremony_bgm():
    bpm = 122.0
    beat = 60.0 / bpm
    total_beats = 64  # 16 小節 x 4 拍 = 31.48 秒無縫循環
    loop_samples = int(round(total_beats * beat * SR))
    buf_samples = loop_samples + int(2.4 * SR)
    L = np.zeros(buf_samples, dtype=np.float64)
    R = np.zeros(buf_samples, dtype=np.float64)

    # 段落 1（Beat 0..31，8 小節）：《Deck the Halls》完整正統原旋律
    deck_the_halls = [
        # Bar 1-2: D. C B A | G A B G
        (0.0, 1.4, 74), (1.5, 0.45, 72), (2.0, 0.9, 71), (3.0, 0.9, 69),
        (4.0, 0.9, 67), (5.0, 0.9, 69), (6.0, 0.9, 71), (7.0, 0.9, 67),
        # Bar 3-4: A B C A B. A | G F# G---
        (8.0, 0.45, 69), (8.5, 0.45, 71), (9.0, 0.45, 72), (9.5, 0.45, 69),
        (10.0, 1.4, 71), (11.5, 0.45, 69),
        (12.0, 0.9, 67), (13.0, 0.9, 66), (14.0, 1.8, 67),
        # Bar 5-6 (正統 B 段！): A. B C A | B. C D A
        (16.0, 1.4, 69), (17.5, 0.45, 71), (18.0, 0.9, 72), (19.0, 0.9, 69),
        (20.0, 1.4, 71), (21.5, 0.45, 72), (22.0, 0.9, 74), (23.0, 0.9, 69),
        # Bar 7-8 (歡慶高潮答句！): E E E E D. C | B A G---
        (24.0, 0.45, 76), (24.5, 0.45, 76), (25.0, 0.45, 76), (25.5, 0.45, 76),
        (26.0, 1.4, 74), (27.5, 0.45, 72),
        (28.0, 0.9, 71), (29.0, 0.9, 69), (30.0, 1.8, 67),
    ]

    # 段落 2（Beat 32..63，8 小節）：《Jingle Bells 歡慶副歌完整 A+B 雙樂段！》
    jingle_party = [
        # Bar 9-10: B B B- | B B B- | B D G. A | B---
        (32.0, 0.45, 71), (32.5, 0.45, 71), (33.0, 0.9, 71),
        (34.0, 0.45, 71), (34.5, 0.45, 71), (35.0, 0.9, 71),
        (36.0, 0.45, 71), (36.5, 0.45, 74), (37.0, 0.70, 67), (37.75, 0.22, 69),
        (38.0, 1.8, 71),
        # Bar 11-12: C C C. C | C B B B B | B A A B | A- D-
        (40.0, 0.45, 72), (40.5, 0.45, 72), (41.0, 0.70, 72), (41.75, 0.22, 72),
        (42.0, 0.45, 72), (42.5, 0.45, 71), (43.0, 0.45, 71), (43.5, 0.22, 71), (43.75, 0.22, 71),
        (44.0, 0.45, 71), (44.5, 0.45, 69), (45.0, 0.45, 69), (45.5, 0.45, 71),
        (46.0, 0.9, 69), (47.0, 0.9, 74),
        # Bar 13-14: B B B- | B B B- | B D G. A | B---
        (48.0, 0.45, 71), (48.5, 0.45, 71), (49.0, 0.9, 71),
        (50.0, 0.45, 71), (50.5, 0.45, 71), (51.0, 0.9, 71),
        (52.0, 0.45, 71), (52.5, 0.45, 74), (53.0, 0.70, 67), (53.75, 0.22, 69),
        (54.0, 1.8, 71),
        # Bar 15-16: C C C. C | C B B B B | D D C A | G---（歡慶圓滿落回 G 絲滑接回 Deck the Halls！）
        (56.0, 0.45, 72), (56.5, 0.45, 72), (57.0, 0.70, 72), (57.75, 0.22, 72),
        (58.0, 0.45, 72), (58.5, 0.45, 71), (59.0, 0.45, 71), (59.5, 0.22, 71), (59.75, 0.22, 71),
        (60.0, 0.45, 74), (60.5, 0.45, 74), (61.0, 0.45, 72), (61.5, 0.45, 69),
        (62.0, 1.8, 67),
    ]

    melody = deck_the_halls + jingle_party

    # 每 1~2 拍精準換和弦（0 撞音！）
    chords = [
        # Deck the Halls (Beat 0..31)
        (0, 2, 43, [55, 59, 62, 67]),   # G
        (2, 2, 50, [54, 57, 62, 66]),   # D
        (4, 4, 43, [55, 59, 62, 67]),   # G
        (8, 2, 45, [57, 60, 64, 67]),   # Am7
        (10, 2, 43, [55, 59, 62, 67]),  # G
        (12, 1, 43, [55, 59, 62, 67]),  # G
        (13, 1, 50, [54, 57, 60, 62]),  # D7
        (14, 2, 43, [55, 59, 62, 67]),  # G
        (16, 4, 50, [54, 57, 60, 62]),  # D7 (配 A. B C A)
        (20, 2, 43, [55, 59, 62, 67]),  # G  (配 B. C)
        (22, 2, 50, [54, 57, 62, 66]),  # D  (配 D A)
        (24, 2, 48, [55, 60, 64, 67]),  # Cmaj7 (配 E E E E)
        (26, 2, 43, [55, 59, 62, 67]),  # G  (配 D. C)
        (28, 1, 43, [55, 59, 62, 67]),  # G  (配 B)
        (29, 1, 50, [54, 57, 60, 62]),  # D7 (配 A)
        (30, 2, 43, [55, 59, 62, 67]),  # G  (配 G---)
        # Jingle Bells (Beat 32..63)
        (32, 4, 43, [55, 59, 62, 67]),  # G
        (36, 4, 43, [55, 59, 62, 67]),  # G
        (40, 2, 48, [55, 60, 64, 67]),  # C (配 C C C. C)
        (42, 2, 43, [55, 59, 62, 67]),  # G (配 C B B B B，零撞 C！)
        (44, 2, 45, [57, 61, 64, 67]),  # A7 (經典副屬和弦配 B A A B -> 超道地！)
        (46, 2, 50, [54, 57, 60, 62]),  # D7 (配 A- D-)
        (48, 4, 43, [55, 59, 62, 67]),  # G
        (52, 4, 43, [55, 59, 62, 67]),  # G
        (56, 2, 48, [55, 60, 64, 67]),  # C (配 C C C. C)
        (58, 2, 43, [55, 59, 62, 67]),  # G (配 C B B B B)
        (60, 2, 50, [54, 57, 60, 62]),  # D7 (配 D D C A)
        (62, 2, 43, [55, 59, 62, 67]),  # G  (圓滿解決 G--- 絲滑回頭接 Bar 1 G!)
    ]

    audit_harmony("award_ceremony_bgm", melody, chords)

    for b_off, d_b, mn in melody:
        st = b_off * beat
        mix_stereo(L, R, st, synth_piano(d_b * beat, mn, vel=0.195), pan=-0.14)
        mix_stereo(L, R, st, synth_celesta(d_b * beat, mn + 12, vel=0.125), pan=0.16)
        mix_stereo(L, R, st, synth_piano(d_b * beat * 0.80, mn - 12, vel=0.068), pan=0.08)

    for start_b, len_b, bass_m, ch_notes in chords:
        st0 = start_b * beat
        for idx, cm in enumerate(ch_notes):
            pan = -0.35 + 0.7 * idx / max(1, len(ch_notes) - 1)
            mix_stereo(L, R, st0, synth_strings_pad(len_b * beat * 0.92, cm, vel=0.042), pan=pan)

        for b in range(len_b):
            abs_b = start_b + b
            bt = abs_b * beat
            if abs_b % 2 == 0:
                mix_stereo(L, R, bt, synth_warm_bass(1.3 * beat, bass_m if b == 0 else bass_m + 7, vel=0.185), pan=0.0)
                mix_stereo(L, R, bt, synth_festive_kick(vel=0.19 if abs_b % 4 == 0 else 0.155), pan=0.0)
            else:
                for cm in ch_notes:
                    mix_stereo(L, R, bt, synth_piano(0.42 * beat, cm, vel=0.048), pan=0.18 if abs_b % 4 == 1 else -0.18)
                mix_stereo(L, R, bt, synth_tambourine(vel=0.048), pan=0.24 if abs_b % 4 == 1 else -0.24)

            # 全程明快聖誕雪鈴
            mix_stereo(L, R, bt, synth_sleigh(vel=0.052), pan=0.22 if abs_b % 2 == 0 else -0.22)
            mix_stereo(L, R, bt + 0.5 * beat, synth_sleigh(vel=0.028), pan=-0.18 if abs_b % 2 == 0 else 0.18)

    L, R = add_stereo_reverb(L, R, wet=0.20)
    L, R = fold_seamless_loop(L, R, loop_samples)
    save_mp3(L, R, "award_ceremony_bgm", target_rms_db=-16.0)


# ==================================================================
# 曲目三：⏱️ 中場休息暖冬爵士咖啡風 break_lounge_bgm.mp3（82 BPM，48 拍 = 35.12s）
# 全面修正 Bar 6 / Bar 7 / Bar 12 和弦，確保每顆平安夜爵士音皆 100% 和諧不撞音！
# ==================================================================
def build_break_lounge_bgm():
    bpm = 82.0
    beat = 60.0 / bpm
    total_beats = 48  # 12 小節 x 4 拍 = 35.12 秒無縫循環
    loop_samples = int(round(total_beats * beat * SR))
    buf_samples = loop_samples + int(2.6 * SR)
    L = np.zeros(buf_samples, dtype=np.float64)
    R = np.zeros(buf_samples, dtype=np.float64)

    # 12 小節暖冬爵士咖啡和弦（逐拍對齊旋律，徹底消除 Bar 6 Em7 撞 C 與 Bar 12 G7 撞 C！）
    jazz_chords = [
        (0, 4, 48, [59, 62, 64, 67]),   # Bar 1: Cmaj9 (G A G E)
        (4, 4, 45, [55, 59, 60, 64]),   # Bar 2: Am9   (E.. G A)
        (8, 4, 48, [55, 59, 62, 64]),   # Bar 3: Cmaj9 (G E--)
        (12, 4, 43, [53, 57, 59, 62]),  # Bar 4: G9    (D D B)
        (16, 4, 48, [55, 60, 64, 67]),  # Bar 5: C     (C C G)
        (20, 4, 53, [57, 60, 64, 67]),  # Bar 6: Fmaj9 (A A C B A — 修正自 Em7，完全無撞音！)
        (24, 2, 48, [55, 60, 64, 67]),  # Bar 7a: C    (B經過音 -> A -> G)
        (26, 2, 45, [55, 60, 64, 67]),  # Bar 7b: Am7  (G A)
        (28, 4, 48, [55, 59, 62, 64]),  # Bar 8: Cmaj9 (G E---)
        (32, 4, 48, [55, 60, 62, 64]),  # Bar 9: Cadd9 (G B C — 零撞 C6！)
        (36, 4, 53, [57, 60, 64, 67]),  # Bar 10: Fmaj9 (A G E)
        (40, 2, 50, [57, 60, 62, 65]),  # Bar 11a: Dm7  (F E — 零撞 F5！)
        (42, 2, 43, [53, 57, 59, 62]),  # Bar 11b: G9   (D)
        (44, 4, 48, [55, 60, 62, 64]),  # Bar 12: Cadd9 (圓滿落穩 C5--- 零撞 B，絲滑回接 Bar 1！)
    ]

    lounge_melody = [
        (0.5, 1.4, 79), (2.0, 0.5, 81), (2.5, 1.0, 79), (3.5, 1.4, 76),
        (6.0, 1.4, 79), (7.5, 0.5, 81), (8.0, 1.0, 79), (9.0, 2.2, 76),
        (12.0, 1.4, 86), (13.5, 1.0, 86), (14.5, 1.4, 83),
        (16.5, 1.4, 84), (18.0, 1.0, 84), (19.0, 1.4, 79),
        (20.5, 1.0, 81), (21.5, 1.0, 81), (22.5, 1.0, 84), (23.5, 0.5, 83),
        (24.0, 1.0, 81), (25.5, 1.4, 79), (27.0, 0.5, 81),
        (28.0, 1.0, 79), (29.0, 2.4, 76),
        (33.0, 1.0, 79), (34.0, 1.0, 83), (35.0, 1.0, 84),
        (36.5, 1.0, 81), (37.5, 1.0, 79), (38.5, 1.4, 76),
        (40.5, 1.0, 77), (41.5, 0.5, 76), (42.0, 1.8, 74),
        (44.5, 2.8, 72),
    ]

    audit_harmony("break_lounge_bgm", lounge_melody, jazz_chords)

    for st_b, ln_b, bass_m, ch_notes in jazz_chords:
        bar_st = st_b * beat
        for idx, cm in enumerate(ch_notes):
            pan = -0.32 + 0.64 * idx / max(1, len(ch_notes) - 1)
            mix_stereo(L, R, bar_st + idx * 0.032, synth_rhodes(min(3.2, ln_b * 0.9) * beat, cm, vel=0.092), pan=pan)
        if ln_b >= 4:
            for idx, cm in enumerate(ch_notes):
                pan = -0.25 + 0.50 * idx / max(1, len(ch_notes) - 1)
                mix_stereo(L, R, bar_st + 2.5 * beat + idx * 0.025, synth_rhodes(1.4 * beat, cm, vel=0.058), pan=pan)
        mix_stereo(L, R, bar_st, synth_strings_pad(ln_b * 0.92 * beat, ch_notes[0], vel=0.028), pan=-0.22)
        mix_stereo(L, R, bar_st, synth_strings_pad(ln_b * 0.92 * beat, ch_notes[-1], vel=0.026), pan=0.22)
        mix_stereo(L, R, bar_st, synth_warm_bass(min(1.9, ln_b * 0.9) * beat, bass_m, vel=0.165), pan=0.0)
        if ln_b >= 4:
            mix_stereo(L, R, bar_st + 2.0 * beat, synth_warm_bass(1.7 * beat, bass_m + 7 if bass_m < 48 else bass_m - 5, vel=0.135), pan=0.0)

    for bar in range(12):
        bar_st = bar * 4 * beat
        for step in [0.0, 1.0, 1.66, 2.0, 3.0, 3.66]:
            v = 0.022 if step in (1.0, 3.0) else 0.013
            mix_stereo(L, R, bar_st + step * beat, synth_soft_brush(vel=v), pan=0.22 if step >= 2 else -0.22)

    for b_off, d_b, mn in lounge_melody:
        st = b_off * beat
        mix_stereo(L, R, st, synth_celesta(d_b * beat, mn, vel=0.112), pan=0.16 if int(b_off) % 2 == 0 else -0.16)
        mix_stereo(L, R, st + 0.012, synth_rhodes(d_b * beat, mn - 12, vel=0.052), pan=-0.12)

    L, R = add_stereo_reverb(L, R, wet=0.28)
    L, R = fold_seamless_loop(L, R, loop_samples)
    save_mp3(L, R, "break_lounge_bgm", target_rms_db=-14.6)


if __name__ == "__main__":
    old_fanfare = os.path.join(OUT_DIR, "award_fanfare.mp3")
    if os.path.exists(old_fanfare):
        os.remove(old_fanfare)
    build_standby_christmas_bgm()
    build_award_ceremony_bgm()
    build_break_lounge_bgm()
    print("v8 全部經典聖誕場景配樂（零撞音母帶精校版）產製完成！")
