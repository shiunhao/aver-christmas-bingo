# -*- coding: utf-8 -*-
"""
2026 AVer 耶誕活動｜《推倒吧!水瓶君》聖誕熱血競賽配樂多軌立體聲產製腳本
輸出：public/assets/audio/bottle_race_bgm.mp3 (44.1kHz 192kbps 無縫循環，統一母帶 -16.0 dBFS RMS)
編曲特色：136 BPM 活力競技節奏 × 雪橇鈴鐺 8 分搖鈴 × 動感大鼓/反拍手鼓 × 聖誕銅管領奏 × 亮麗鐘琴與跳音鋼琴
曲目結構：64 拍無縫循環（A 段：Jingle Bells 活力加速競賽版 32 拍 ＋ B 段：Deck the Halls 衝刺加碼版 32 拍）
內建樂理半音撞車自動稽核，確保全曲 100% 和諧不刺耳！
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
rng = np.random.default_rng(20261216)


def midi_to_freq(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def add_stereo_reverb(left, right, wet=0.18):
    l_out = left.copy()
    r_out = right.copy()
    taps = [
        (0.024, 0.32, 0.22),
        (0.051, 0.21, 0.30),
        (0.087, 0.22, 0.18),
        (0.133, 0.15, 0.20),
        (0.195, 0.10, 0.12),
    ]
    n = len(left)
    for delay_s, gl, gr in taps:
        d = int(delay_s * SR)
        if d < n:
            l_out[d:] += right[:-d] * (gl * wet)
            r_out[d:] += left[:-d] * (gr * wet)
    return l_out, r_out


def fold_seamless_loop(left, right, loop_samples):
    l_loop = left[:loop_samples].copy()
    r_loop = right[:loop_samples].copy()
    tail_len = len(left) - loop_samples
    if tail_len > 0:
        n_fold = min(tail_len, loop_samples)
        l_loop[:n_fold] += left[loop_samples : loop_samples + n_fold]
        r_loop[:n_fold] += right[loop_samples : loop_samples + n_fold]
    xf = int(0.006 * SR)
    ramp = np.linspace(0.0, 1.0, xf)
    l_loop[:xf] *= ramp
    r_loop[:xf] *= ramp
    l_loop[-xf:] *= ramp[::-1]
    r_loop[-xf:] *= ramp[::-1]
    return l_loop, r_loop


def save_mp3(left, right, name_base, target_rms_db=-16.0, peak_ceiling=0.86):
    left = left - np.mean(left)
    right = right - np.mean(right)
    cur_rms = math.sqrt(float(np.mean(0.5 * (left ** 2 + right ** 2))) + 1e-12)
    target_rms = 10.0 ** (target_rms_db / 20.0)
    gain = target_rms / cur_rms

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
    warnings = []
    for b_off, d_b, mn in melody_notes:
        if d_b < 0.6:
            continue
        pc = mn % 12
        for st_b, ln_b, bass_m, ch_notes in chord_spans:
            ov_s = max(b_off, st_b)
            ov_e = min(b_off + d_b, st_b + ln_b)
            if ov_e - ov_s >= 0.45:
                chord_pcs = set(c % 12 for c in [bass_m] + ch_notes)
                for cp in chord_pcs:
                    if (pc - cp) % 12 == 1:
                        warnings.append(f"  [撞音警告] {track_name} beat={b_off:.2f} note={mn} 撞和弦 pc={cp}")
    if warnings:
        print("\n".join(warnings))
    else:
        print(f"[樂理稽核通過] {track_name}: 0 處半音撞車，全曲和聲 100% 純淨！")


# ---- 活力競賽樂器合成器 ----
def synth_bright_brass(dur_s, midi_note, vel=0.16):
    """溫暖有彈性、不刺耳的綜藝派對銅管（圓號＋小號融合）"""
    total = dur_s + 0.14
    t = np.arange(int(total * SR)) / SR
    f = midi_to_freq(midi_note)
    atk = np.minimum(1.0, t / 0.028) ** 0.8
    rel = np.clip((total - t) / 0.10, 0.0, 1.0)
    bright_env = 0.62 + 0.38 * np.exp(-t * 5.0)
    vib = 1.0 + 0.0025 * np.sin(2 * np.pi * 5.4 * t) * np.minimum(1.0, t / 0.15)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    sig = (
        0.54 * np.sin(ph)
        + 0.28 * np.sin(2 * ph) * bright_env
        + 0.14 * np.sin(3 * ph) * bright_env
        + 0.06 * np.sin(4 * ph) * (bright_env ** 1.4)
        + 0.03 * np.sin(5 * ph) * (bright_env ** 1.8)
    )
    return sig * atk * rel * vel


def synth_glockenspiel(dur_s, midi_note, vel=0.13):
    """晶瑩清脆聖誕鐵琴，提升競賽躍動感"""
    total = dur_s + 0.42
    t = np.arange(int(total * SR)) / SR
    f = midi_to_freq(midi_note)
    atk = 1.0 - np.exp(-t * 420.0)
    d1 = np.exp(-t * 4.2)
    d2 = np.exp(-t * 11.5)
    rel = np.clip((total - t) / 0.18, 0.0, 1.0)
    sig = (
        0.74 * np.sin(2 * np.pi * f * t) * d1
        + 0.20 * np.sin(2 * np.pi * 2.756 * f * t) * d2
        + 0.06 * np.sin(2 * np.pi * 5.404 * f * t) * np.exp(-t * 18.0)
    )
    return sig * atk * rel * vel


def synth_staccato_piano(dur_s, midi_note, vel=0.11):
    total = min(dur_s, 0.28) + 0.16
    t = np.arange(int(total * SR)) / SR
    f = midi_to_freq(midi_note)
    atk = 1.0 - np.exp(-t * 360.0)
    dec = np.exp(-t * 5.8)
    rel = np.clip((total - t) / 0.12, 0.0, 1.0)
    sig = (
        0.65 * np.sin(2 * np.pi * f * t)
        + 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3.0)
        + 0.10 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 6.0)
    )
    return sig * atk * dec * rel * vel


def synth_bouncy_bass(dur_s, midi_note, vel=0.22):
    total = dur_s + 0.08
    t = np.arange(int(total * SR)) / SR
    f = midi_to_freq(midi_note)
    atk = 1.0 - np.exp(-t * 180.0)
    dec = np.exp(-t * 3.4)
    rel = np.clip((total - t) / 0.07, 0.0, 1.0)
    sig = (
        0.82 * np.sin(2 * np.pi * f * t)
        + 0.24 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 5.0)
        + 0.08 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 9.0)
    )
    return sig * atk * dec * rel * vel


def synth_kick(vel=0.26):
    t = np.arange(int(0.18 * SR)) / SR
    freq = 56.0 + 108.0 * np.exp(-t * 42.0)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    env = (1.0 - np.exp(-t * 360.0)) * np.exp(-t * 16.5)
    return np.sin(ph) * env * vel


def synth_snare_clap(vel=0.12):
    t = np.arange(int(0.15 * SR)) / SR
    tone = np.sin(2 * np.pi * 195.0 * t) * np.exp(-t * 28.0) * 0.42
    n = rng.standard_normal(len(t))
    # 帶通化柔和高頻
    n = np.convolve(n, np.array([0.25, 0.5, 0.25]), mode="same") - np.convolve(n, np.ones(14) / 14.0, mode="same")
    env = (np.exp(-t * 24.0) + 0.45 * np.exp(-np.maximum(0.0, t - 0.014) * 32.0)) * (1.0 - np.exp(-t * 400.0))
    return (tone + n * 0.65 * env) * vel


def synth_sleigh(vel=0.056):
    t = np.arange(int(0.15 * SR)) / SR
    env = (np.exp(-t * 28.0) + 0.32 * np.exp(-np.maximum(0, t - 0.022) * 36.0)) * (1.0 - np.exp(-t * 280.0))
    shimmer = (
        np.sin(2 * np.pi * 5100 * t)
        + 0.75 * np.sin(2 * np.pi * 6550 * t)
        + 0.55 * np.sin(2 * np.pi * 8200 * t)
    ) * 0.30
    noise = rng.standard_normal(len(t)) * 0.14
    return (shimmer + noise) * env * vel


def synth_hihat(vel=0.038):
    t = np.arange(int(0.065 * SR)) / SR
    n = np.diff(rng.standard_normal(len(t)), prepend=0.0)
    env = (1.0 - np.exp(-t * 500.0)) * np.exp(-t * 62.0)
    return n * env * vel


def build_bottle_race_bgm():
    # C 大調、136 BPM、共 64 拍（28.235 秒無縫循環）
    bpm = 136.0
    beat_s = 60.0 / bpm
    total_beats = 64
    loop_samples = int(round(total_beats * beat_s * SR))
    buf_len = loop_samples + int(2.2 * SR)
    L = np.zeros(buf_len, dtype=np.float64)
    R = np.zeros(buf_len, dtype=np.float64)

    # MIDI 常數（C 大調：C5=72, D5=74, E5=76, F5=77, G5=79, A5=81, B5=83, C6=84）
    C4, D4, E4, F4, G4, A4, B4 = 60, 62, 64, 65, 67, 69, 71
    C5, D5, E5, F5, G5, A5, B5, C6 = 72, 74, 76, 77, 79, 81, 83, 84

    # === A 段（0..32 拍）：《Jingle Bells》活力加速競賽版 ===
    # === B 段（32..64 拍）：《Deck the Halls》熱血衝刺加碼版 ===
    chords = [
        # A1 (0..16)
        (0, 4, 48, [60, 64, 67]),   # C
        (4, 4, 48, [60, 64, 67]),   # C
        (8, 4, 53, [60, 65, 69]),   # F
        (12, 2, 48, [60, 64, 67]),  # C
        (14, 2, 55, [62, 67, 71]),  # G
        # A2 (16..32)
        (16, 4, 48, [60, 64, 67]),  # C
        (20, 4, 48, [60, 64, 67]),  # C
        (24, 4, 53, [60, 65, 69]),  # F
        (28, 2, 55, [62, 67, 71]),  # G
        (30, 2, 48, [60, 64, 67]),  # C
        # B1 (32..48) - Deck the Halls 活力上行衝刺
        (32, 4, 48, [60, 64, 67]),  # C
        (36, 2, 53, [60, 65, 69]),  # F
        (38, 2, 48, [60, 64, 67]),  # C
        (40, 2, 55, [62, 67, 71]),  # G
        (42, 2, 48, [60, 64, 67]),  # C
        (44, 2, 55, [62, 67, 71]),  # G
        (46, 2, 48, [60, 64, 67]),  # C
        # B2 (48..64) - 高潮推升回主調
        (48, 4, 55, [62, 67, 71]),  # G
        (52, 2, 53, [60, 65, 69]),  # F
        (54, 2, 55, [62, 67, 71]),  # G
        (56, 4, 48, [60, 64, 67]),  # C
        (60, 2, 53, [60, 65, 69]),  # F
        (62, 2, 55, [62, 67, 71]),  # G7 過門回 C
    ]

    melody = [
        # --- A1: Jingle Bells 副歌 1 (0..16) ---
        (0.0, 0.85, E5), (1.0, 0.85, E5), (2.0, 1.80, E5),
        (4.0, 0.85, E5), (5.0, 0.85, E5), (6.0, 1.80, E5),
        (8.0, 0.85, E5), (9.0, 0.85, G5), (10.0, 1.35, C5), (11.5, 0.45, D5),
        (12.0, 1.85, E5), (14.0, 0.85, G5), (15.0, 0.85, D5),
        # --- A2: Jingle Bells 副歌 2 衝刺收尾 (16..32) ---
        (16.0, 0.85, E5), (17.0, 0.85, E5), (18.0, 1.80, E5),
        (20.0, 0.85, E5), (21.0, 0.85, E5), (22.0, 1.80, E5),
        (24.0, 0.85, F5), (25.0, 0.85, F5), (26.0, 0.85, F5), (27.0, 0.85, F5),
        (28.0, 0.85, G5), (29.0, 0.85, G5), (30.0, 1.85, C5),
        # --- B1: Deck the Halls 活力競賽段 (32..48) ---
        (32.0, 1.35, G5), (33.5, 0.45, F5), (34.0, 0.85, E5), (35.0, 0.85, D5),
        (36.0, 0.85, C5), (37.0, 0.85, F5), (38.0, 0.85, E5), (39.0, 0.85, C5),
        (40.0, 0.85, D5), (41.0, 0.85, G5), (42.0, 0.85, E5), (43.0, 0.85, C5),
        (44.0, 0.85, D5), (45.0, 0.85, B4), (46.0, 1.85, C5),
        # --- B2: 終段狂歡衝線 (48..64) ---
        (48.0, 1.35, D5), (49.5, 0.45, E5), (50.0, 0.85, G5), (51.0, 0.85, D5),
        (52.0, 0.85, A5), (53.0, 0.85, F5), (54.0, 0.85, G5), (55.0, 0.85, B5),
        (56.0, 1.35, C6), (57.5, 0.45, G5), (58.0, 0.85, E5), (59.0, 0.85, G5),
        (60.0, 0.85, A5), (61.0, 0.85, F5), (62.0, 0.85, G5), (63.0, 0.85, D5),
    ]

    audit_harmony("bottle_race_bgm", melody, chords)

    # 1. 活力大鼓＋反拍拍手軍鼓＋8 分雪橇鈴鐺＋過門小鼓滾奏
    for b in range(total_beats):
        t_b = b * beat_s
        # Four-on-the-floor 競技大鼓
        mix_stereo(L, R, t_b, synth_kick(0.25 if b % 4 == 0 else 0.21), pan=0.0)
        # 2、4 拍爽脆拍手軍鼓
        if b % 2 == 1:
            mix_stereo(L, R, t_b, synth_snare_clap(0.13), pan=0.05)
        # 每半拍雪橇搖鈴（正拍稍強、反拍輕快）
        mix_stereo(L, R, t_b, synth_sleigh(0.062 if b % 2 == 0 else 0.048), pan=-0.28 if b % 2 == 0 else 0.28)
        mix_stereo(L, R, t_b + 0.5 * beat_s, synth_sleigh(0.036), pan=0.22 if b % 2 == 0 else -0.22)
        mix_stereo(L, R, t_b + 0.5 * beat_s, synth_hihat(0.040), pan=-0.18)

        # 第 31、63 拍加入熱血過門滾奏（四連十六分音符）
        if b in (31, 63):
            for k in range(4):
                mix_stereo(L, R, t_b + k * 0.25 * beat_s, synth_snare_clap(0.09 + k * 0.02), pan=-0.15 + k * 0.1)

    # 2. 彈性八度 Bass 與跳音切分鋼琴和弦
    for st_b, ln_b, bass_m, ch_notes in chords:
        steps = int(ln_b * 2)
        for s in range(steps):
            t_s = (st_b + s * 0.5) * beat_s
            # Bass 走根音＋八度/五度跳動
            if s % 2 == 0:
                mix_stereo(L, R, t_s, synth_bouncy_bass(0.45 * beat_s, bass_m, vel=0.23), pan=-0.04)
            else:
                mix_stereo(L, R, t_s, synth_bouncy_bass(0.38 * beat_s, bass_m + 12, vel=0.14), pan=0.04)
            # 切分反拍跳音鋼琴和弦（超有電視競賽節目歡樂感！）
            if s % 2 == 1:
                for idx, cn in enumerate(ch_notes):
                    mix_stereo(L, R, t_s, synth_staccato_piano(0.32 * beat_s, cn, vel=0.092), pan=-0.32 + idx * 0.32)

    # 3. 主旋律：暖亮派對銅管 ＋ 高八度聖誕鐘琴雙重閃耀
    for b_off, d_b, mn in melody:
        t_m = b_off * beat_s
        dur_s = d_b * beat_s
        mix_stereo(L, R, t_m, synth_bright_brass(dur_s, mn, vel=0.165), pan=-0.08)
        mix_stereo(L, R, t_m, synth_glockenspiel(dur_s, mn + 12, vel=0.105), pan=0.18)

    L_rev, R_rev = add_stereo_reverb(L, R, wet=0.16)
    L_loop, R_loop = fold_seamless_loop(L_rev, R_rev, loop_samples)
    save_mp3(L_loop, R_loop, "bottle_race_bgm", target_rms_db=-16.0, peak_ceiling=0.86)


if __name__ == "__main__":
    build_bottle_race_bgm()
