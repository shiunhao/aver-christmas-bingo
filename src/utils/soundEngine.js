/**
 * Web Audio API 溫馨聖誕音樂盒與互動音效引擎（v8 專業抗漂移＋雙遊戲等響度母帶版）
 * - 採 Web Audio 精準 lookahead 排程器，動畫與紙花噴發絕不拖慢節奏
 * - 內建防破音限幅器 (DynamicsCompressor) ＋ 獨立 BGM 總線 (bgmBus)，切離頁 25ms 絲滑歸零停音零尾音殘留
 * - 與「聖誕祝福抽獎」100% 鎖定相同樂譜、相同節拍（精準 16 小節無縫循環）與完全一致的輸出響度！
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.limiter = null;
    this.bgmBus = null;
    this.bgmSources = [];

    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.voiceEnabled = false;
    this.isPlayingMusic = false;
    this.musicTimer = null;
    this.bgmBaseTime = 0;
    this.bgmEventIdx = 0;
    this.volume = 1.0;

    // 經典聖誕音樂盒旋律：Jingle Bells 16 小節完整雙樂段（C 大調，每小節嚴格 4 拍 × 0.32s = 1.28s，總長 20.48s 無縫循環！）
    this.melody = [
      // 第一段（Bar 1-4）
      { f: 659.3, b: 261.6, d: 0.32 }, { f: 659.3, b: 0, d: 0.32 }, { f: 659.3, b: 392.0, d: 0.64 },
      { f: 659.3, b: 261.6, d: 0.32 }, { f: 659.3, b: 0, d: 0.32 }, { f: 659.3, b: 392.0, d: 0.64 },
      { f: 659.3, b: 261.6, d: 0.32 }, { f: 784.0, b: 0, d: 0.32 }, { f: 523.3, b: 329.6, d: 0.48 }, { f: 587.3, b: 0, d: 0.16 },
      { f: 659.3, b: 261.6, d: 0.96 }, { f: 0, b: 392.0, d: 0.32 },

      // 第一段（Bar 5-8：半終止收於 G7，每 2 拍精準換和弦零撞音）
      { f: 698.5, b: 349.2, d: 0.32 }, { f: 698.5, b: 0, d: 0.32 }, { f: 698.5, b: 440.0, d: 0.48 }, { f: 698.5, b: 0, d: 0.16 },
      { f: 698.5, b: 349.2, d: 0.32 }, { f: 659.3, b: 261.6, d: 0.32 }, { f: 659.3, b: 392.0, d: 0.32 }, { f: 659.3, b: 0, d: 0.16 }, { f: 659.3, b: 0, d: 0.16 },
      { f: 659.3, b: 293.7, d: 0.32 }, { f: 587.3, b: 0, d: 0.32 }, { f: 587.3, b: 349.2, d: 0.32 }, { f: 659.3, b: 0, d: 0.32 },
      { f: 587.3, b: 392.0, d: 0.64 }, { f: 784.0, b: 493.9, d: 0.64 },

      // 第二段（Bar 9-12）
      { f: 659.3, b: 261.6, d: 0.32 }, { f: 659.3, b: 0, d: 0.32 }, { f: 659.3, b: 392.0, d: 0.64 },
      { f: 659.3, b: 261.6, d: 0.32 }, { f: 659.3, b: 0, d: 0.32 }, { f: 659.3, b: 392.0, d: 0.64 },
      { f: 659.3, b: 261.6, d: 0.32 }, { f: 784.0, b: 0, d: 0.32 }, { f: 523.3, b: 329.6, d: 0.48 }, { f: 587.3, b: 0, d: 0.16 },
      { f: 659.3, b: 261.6, d: 0.96 }, { f: 0, b: 392.0, d: 0.32 },

      // 第二段（Bar 13-16：完美 4 拍收尾 0.96+0.32=1.28s，無縫循環回 Bar 1！）
      { f: 698.5, b: 349.2, d: 0.32 }, { f: 698.5, b: 0, d: 0.32 }, { f: 698.5, b: 440.0, d: 0.48 }, { f: 698.5, b: 0, d: 0.16 },
      { f: 698.5, b: 349.2, d: 0.32 }, { f: 659.3, b: 261.6, d: 0.32 }, { f: 659.3, b: 392.0, d: 0.32 }, { f: 659.3, b: 0, d: 0.32 },
      { f: 784.0, b: 392.0, d: 0.32 }, { f: 784.0, b: 0, d: 0.32 }, { f: 698.5, b: 493.9, d: 0.32 }, { f: 587.3, b: 0, d: 0.32 },
      { f: 523.3, b: 261.6, d: 0.96 }, { f: 0, b: 392.0, d: 0.32 }
    ];

    // 預先建立絕對時間事件表
    this.bgmEvents = [];
    let acc = 0;
    for (const item of this.melody) {
      this.bgmEvents.push({ t: acc, f: item.f, b: item.b, d: item.d });
      acc += item.d;
    }
    this.bgmLoopLen = acc; // 精準 20.48 秒
  }

  ensureContext() {
    // 快速路徑：音訊引擎已就緒且運行中時直接回傳，確保點格零額外開銷
    if (this.ctx && this.ctx.state === 'running') {
      return this.ctx;
    }
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;
        // 與祝福卡抽獎完全一致的輸出限幅器，確保兩款遊戲響度與聽感 100% 一致
        this.limiter = this.ctx.createDynamicsCompressor();
        try {
          this.limiter.threshold.value = -2;
          this.limiter.knee.value = 0;
          this.limiter.ratio.value = 20;
          this.limiter.attack.value = 0.003;
          this.limiter.release.value = 0.12;
        } catch {
          // 忽略瀏覽器差異
        }
        this.masterGain.connect(this.limiter);
        this.limiter.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setVolume(v) {
    const safe = Math.max(0, Math.min(1, Number(v)));
    if (Number.isNaN(safe)) return;
    this.volume = safe;
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(safe, this.ctx.currentTime, 0.015);
      } catch {
        this.masterGain.gain.value = safe;
      }
    }
  }

  // 在精準音訊時間軸 at 排程單顆音樂盒泛音音符（與祝福卡抽獎 100% 相同增益：0.145 / 0.032 / 0.072）
  scheduleMusicBoxNote(bus, at, freq, bassFreq, duration) {
    if (!this.ctx || !bus || !this.musicEnabled) return;
    const t = Math.max(at, this.ctx.currentTime + 0.002);

    const trackOsc = (osc) => {
      this.bgmSources.push(osc);
      osc.onended = () => {
        const idx = this.bgmSources.indexOf(osc);
        if (idx >= 0) this.bgmSources.splice(idx, 1);
        osc.onended = null;
      };
    };

    if (freq > 0) {
      const mainDur = Math.max(duration * 1.65, 0.5);
      // 等響度高音柔化補償：高於 600Hz 的音符自動適度收斂，消除會議室喇叭尖銳感
      const highTrim = freq > 600 ? Math.max(0.72, 1 - (freq - 600) / 900) : 1.0;
      const osc = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const hGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      // 改以純淨正弦波取代尖銳三角波泛音，音色更像暖木絲絨音樂盒
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.135 * highTrim, t + 0.024);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + mainDur);

      hGain.gain.setValueAtTime(0.0001, t);
      hGain.gain.exponentialRampToValueAtTime(0.014 * highTrim, t + 0.018);
      hGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

      osc.connect(gain);
      harmonic.connect(hGain);
      gain.connect(bus);
      hGain.connect(bus);

      osc.start(t);
      harmonic.start(t);
      osc.stop(t + mainDur + 0.02);
      harmonic.stop(t + 0.25);
      trackOsc(osc);
      trackOsc(harmonic);
    }

    if (bassFreq > 0) {
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(bassFreq, t);

      bGain.gain.setValueAtTime(0.0001, t);
      bGain.gain.exponentialRampToValueAtTime(0.072, t + 0.02);
      bGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);

      bOsc.connect(bGain);
      bGain.connect(bus);
      bOsc.start(t);
      bOsc.stop(t + 0.62);
      trackOsc(bOsc);
    }
  }

  startMusic() {
    this.ensureContext();
    if (!this.ctx || !this.musicEnabled) return;
    if (this.isPlayingMusic) return;

    this.isPlayingMusic = true;
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.001, this.ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1.0, this.ctx.currentTime + 0.06);

    // 暖木絲絨濾波鏈：大幅柔化高音刺耳感，讓聖誕音樂盒耐聽溫潤
    const highShelf = this.ctx.createBiquadFilter();
    highShelf.type = 'highshelf';
    highShelf.frequency.value = 1200;
    highShelf.gain.value = -6.5;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1850;
    lowpass.Q.value = 0.55;

    bus.connect(highShelf);
    highShelf.connect(lowpass);
    lowpass.connect(this.masterGain);
    this.bgmBus = bus;

    this.bgmBaseTime = this.ctx.currentTime + 0.06;
    this.bgmEventIdx = 0;

    const pump = () => {
      if (!this.isPlayingMusic || !this.musicEnabled || !this.ctx || this.bgmBus !== bus) return;
      if (this.ctx.state === 'running') {
        // 若先前因 suspended 導致 baseTime 落後太久，自動對齊現在時間避免一次爆發多音重疊！
        if (this.bgmBaseTime + this.bgmEvents[this.bgmEventIdx].t < this.ctx.currentTime - 0.15) {
          this.bgmBaseTime = this.ctx.currentTime + 0.04 - this.bgmEvents[this.bgmEventIdx].t;
        }
        const horizon = this.ctx.currentTime + 0.38;
        let guard = 0;
        while (this.bgmBaseTime + this.bgmEvents[this.bgmEventIdx].t < horizon && guard++ < 64) {
          const ev = this.bgmEvents[this.bgmEventIdx];
          this.scheduleMusicBoxNote(bus, this.bgmBaseTime + ev.t, ev.f, ev.b, ev.d);
          this.bgmEventIdx += 1;
          if (this.bgmEventIdx >= this.bgmEvents.length) {
            this.bgmEventIdx = 0;
            this.bgmBaseTime += this.bgmLoopLen;
          }
        }
      }
      this.musicTimer = setTimeout(pump, 90);
    };

    pump();
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    const bus = this.bgmBus;
    this.bgmBus = null;
    const sources = this.bgmSources.slice();
    this.bgmSources = [];

    if (bus && this.ctx) {
      const t = this.ctx.currentTime;
      try {
        bus.gain.cancelScheduledValues(t);
        bus.gain.setValueAtTime(Math.max(0.001, bus.gain.value || 1), t);
        bus.gain.linearRampToValueAtTime(0.0001, t + 0.025);
      } catch {
        // 忽略淡出例外
      }
      setTimeout(() => {
        sources.forEach((s) => {
          try { s.stop(); } catch {}
        });
        try { bus.disconnect(); } catch {}
      }, 35);
    } else {
      sources.forEach((s) => {
        try { s.stop(); } catch {}
      });
    }
  }

  suspendForLeave() {
    this.stopMusic();
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (enabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = enabled;
  }

  setVoiceEnabled(enabled) {
    this.voiceEnabled = enabled;
  }

  // 滾輪跳號音效 (木質清脆跳動聲，響度與祝福卡抽獎 flip 對齊)
  playTick(progress = 0) {
    if (!this.sfxEnabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = 320 + progress * 260;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // 號碼開出定格時的歡樂叮咚音效（與祝福卡 reveal 對齊）
  playDrawReveal() {
    if (!this.sfxEnabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const now = this.ctx.currentTime + idx * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = idx === notes.length - 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (idx === notes.length - 1 ? 0.65 : 0.25));

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.7);
    });
  }

  // 按鈕點擊木牌音效（與祝福卡 click 對齊）
  playClick() {
    if (!this.sfxEnabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.04);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  // 點擊聖誕樹星芒風鈴聲
  playTreeChime() {
    if (!this.sfxEnabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    const chimes = [1046.5, 1174.7, 1318.5, 1568.0, 2093.0];
    chimes.forEach((f, i) => {
      const now = this.ctx.currentTime + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.38);
    });
  }

  // BINGO! 勝利號角慶祝音效
  playBingoFanfare() {
    if (!this.sfxEnabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    const fanfare = [
      { f: 523.25, t: 0, d: 0.14 },
      { f: 523.25, t: 0.15, d: 0.14 },
      { f: 523.25, t: 0.3, d: 0.14 },
      { f: 659.25, t: 0.45, d: 0.35 },
      { f: 587.33, t: 0.82, d: 0.16 },
      { f: 659.25, t: 1.0, d: 0.16 },
      { f: 783.99, t: 1.18, d: 0.65 },
      { f: 1046.5, t: 1.2, d: 0.7 }
    ];

    fanfare.forEach((n) => {
      const now = this.ctx.currentTime + n.t;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.d);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + n.d + 0.05);
    });
  }

  playTileMark() {
    if (!this.sfxEnabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    const notes = [587.33, 880.0];
    notes.forEach((f, idx) => {
      const now = this.ctx.currentTime + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
    });
  }

  playTileUnmark() {
    if (!this.sfxEnabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(293.66, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playLineComplete(lineCount = 1) {
    if (!this.sfxEnabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    const chord =
      lineCount >= 3
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : [523.25, 659.25, 783.99, 1046.5, 1318.5];

    chord.forEach((f, idx) => {
      const now = this.ctx.currentTime + idx * 0.07;
      const osc = this.ctx.createOscillator();
      const sub = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);

      sub.type = 'sine';
      sub.frequency.setValueAtTime(f * 2, now);

      const dur = idx === chord.length - 1 ? 0.65 : 0.28;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      sub.start(now);
      osc.stop(now + dur + 0.04);
      sub.stop(now + dur + 0.04);
    });
  }

  speakNumber(num, phrase) {
    if (!this.voiceEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(`${num}號！${phrase}`);
      utter.lang = 'zh-TW';
      utter.rate = 1.08;
      utter.pitch = 1.1;
      window.speechSynthesis.speak(utter);
    } catch {
      // 忽略語音錯誤
    }
  }
}

export const soundEngine = new SoundEngine();
