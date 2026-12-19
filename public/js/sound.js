// 《青蛙武林野球拳》Web Audio API 賽博武俠動態配樂（BGM）＋合成音效引擎（零外部音檔）
// 內建 3 段自動切換賽博古風電音配樂：江湖大廳 (98 BPM) / 擂台決戰 (122 BPM) / 賽點高潮 (134 BPM)

// D 小調五聲音階（D, F, G, A, C）多八度頻率表，呈現正宗武俠江湖感
const NOTE = {
  A1: 55.00, Bb1: 58.27, C2: 65.41, D2: 73.42, F2: 87.31, G2: 98.00,
  A2: 110.00, Bb2: 116.54, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00,
  A3: 220.00, Bb3: 233.08, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00,
  A4: 440.00, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00,
  C6: 1046.50, D6: 1174.66,
};

// 三段動態配樂樂譜（64 步 = 4 小節 16 分音符，循環流暢不單調）
const BGM_THEMES = {
  // 1. 江湖茶樓・賽博古箏漫步 (98 BPM)
  lobby: {
    bpm: 98,
    volume: 0.42,
    chords: [
      [NOTE.D3, NOTE.F3, NOTE.A3],
      [NOTE.Bb2, NOTE.D3, NOTE.F3],
      [NOTE.C3, NOTE.E3, NOTE.G3],
      [NOTE.A2, NOTE.C3, NOTE.E3],
    ],
    bass: [
      NOTE.D2, 0, 0, 0,  0, 0, NOTE.A2, 0,  0, 0, NOTE.D2, 0,  0, 0, 0, 0,
      NOTE.Bb1, 0, 0, 0, 0, 0, NOTE.F2, 0,  0, 0, NOTE.Bb1, 0, 0, 0, 0, 0,
      NOTE.C2, 0, 0, 0,  0, 0, NOTE.G2, 0,  0, 0, NOTE.C2, 0,  0, 0, 0, 0,
      NOTE.A1, 0, 0, 0,  0, 0, NOTE.E3, 0,  0, 0, NOTE.A1, 0,  NOTE.C2, 0, 0, 0,
    ],
    guzheng: [
      NOTE.D4, 0, NOTE.F4, 0,  NOTE.A4, 0, 0, NOTE.G4,  NOTE.F4, 0, NOTE.D4, 0,  NOTE.A3, 0, NOTE.C4, 0,
      NOTE.D4, 0, NOTE.F4, 0,  NOTE.A4, 0, NOTE.C5, 0,  NOTE.A4, 0, NOTE.G4, 0,  NOTE.F4, 0, 0, 0,
      NOTE.G4, 0, NOTE.A4, 0,  NOTE.C5, 0, NOTE.D5, 0,  NOTE.C5, 0, NOTE.A4, 0,  NOTE.G4, 0, NOTE.F4, 0,
      NOTE.E4, 0, NOTE.A4, 0,  NOTE.G4, 0, NOTE.F4, 0,  NOTE.D4, 0, NOTE.C4, 0,  NOTE.A3, 0, 0, 0,
    ],
    kick:  [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    snare: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    wood:  [0,0,1,0, 0,0,1,0, 0,0,0,1, 0,0,1,0],
    hat:   [0,0,1,0, 1,0,1,0, 0,0,1,0, 1,0,1,0],
  },

  // 2. 武林擂台・霓虹電音對決 (122 BPM)
  battle: {
    bpm: 122,
    volume: 0.46,
    chords: [
      [NOTE.D3, NOTE.F3, NOTE.A3],
      [NOTE.Bb2, NOTE.D3, NOTE.F3],
      [NOTE.C3, NOTE.G3, NOTE.C4],
      [NOTE.A2, NOTE.E3, NOTE.A3],
    ],
    bass: [
      NOTE.D2, 0, NOTE.D2, 0,  NOTE.D2, 0, NOTE.F2, 0,  NOTE.D2, 0, NOTE.A2, 0,  NOTE.G2, 0, NOTE.F2, 0,
      NOTE.Bb1, 0, NOTE.Bb1, 0, NOTE.Bb1, 0, NOTE.D2, 0, NOTE.Bb1, 0, NOTE.F2, 0, NOTE.G2, 0, NOTE.F2, 0,
      NOTE.C2, 0, NOTE.C2, 0,  NOTE.C2, 0, NOTE.G2, 0,  NOTE.C2, 0, NOTE.G2, 0,  NOTE.A2, 0, NOTE.G2, 0,
      NOTE.A1, 0, NOTE.A1, 0,  NOTE.A1, 0, NOTE.C2, 0,  NOTE.A1, 0, NOTE.D2, 0,  NOTE.C2, 0, NOTE.A1, 0,
    ],
    guzheng: [
      NOTE.D5, 0, NOTE.A4, NOTE.C5,  NOTE.D5, 0, NOTE.F5, 0,  NOTE.D5, 0, NOTE.C5, NOTE.A4,  NOTE.G4, 0, NOTE.A4, 0,
      NOTE.F4, 0, NOTE.A4, NOTE.C5,  NOTE.D5, 0, NOTE.C5, 0,  NOTE.A4, 0, NOTE.G4, NOTE.F4,  NOTE.D4, 0, NOTE.F4, 0,
      NOTE.G4, 0, NOTE.C5, 0,        NOTE.D5, 0, NOTE.C5, NOTE.A4, NOTE.G4, 0, NOTE.A4, NOTE.C5, NOTE.D5, 0, NOTE.F5, 0,
      NOTE.E5, 0, NOTE.D5, NOTE.C5,  NOTE.A4, 0, NOTE.G4, 0,  NOTE.A4, 0, NOTE.C5, NOTE.A4,  NOTE.D5, 0, 0, 0,
    ],
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    wood:  [0,0,1,0, 0,0,0,1, 0,0,1,0, 0,1,0,0],
    hat:   [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,1],
  },

  // 3. 決戰賽點・兩段翻牌高潮 (134 BPM)
  climax: {
    bpm: 134,
    volume: 0.50,
    chords: [
      [NOTE.D3, NOTE.A3, NOTE.D4],
      [NOTE.Bb2, NOTE.F3, NOTE.D4],
      [NOTE.C3, NOTE.G3, NOTE.C4],
      [NOTE.A2, NOTE.E3, NOTE.A3],
    ],
    bass: [
      NOTE.D2, NOTE.D2, NOTE.A2, NOTE.D2,  NOTE.D2, NOTE.F2, NOTE.G2, NOTE.A2,
      NOTE.D2, NOTE.D2, NOTE.A2, NOTE.D2,  NOTE.C2, NOTE.A1, NOTE.C2, NOTE.D2,
      NOTE.Bb1, NOTE.Bb1, NOTE.F2, NOTE.Bb1, NOTE.Bb1, NOTE.D2, NOTE.F2, NOTE.G2,
      NOTE.Bb1, NOTE.Bb1, NOTE.F2, NOTE.D2,  NOTE.C2, NOTE.D2, NOTE.F2, NOTE.G2,
      NOTE.C2, NOTE.C2, NOTE.G2, NOTE.C2,  NOTE.C2, NOTE.G2, NOTE.A2, NOTE.C3,
      NOTE.C2, NOTE.C2, NOTE.G2, NOTE.C2,  NOTE.A2, NOTE.G2, NOTE.F2, NOTE.E3,
      NOTE.A1, NOTE.A1, NOTE.E3, NOTE.A1,  NOTE.A1, NOTE.C2, NOTE.D2, NOTE.F2,
      NOTE.A1, NOTE.C2, NOTE.D2, NOTE.F2,  NOTE.G2, NOTE.A2, NOTE.C3, NOTE.A2,
    ],
    guzheng: [
      NOTE.D5, NOTE.F5, NOTE.A5, 0,  NOTE.G5, NOTE.F5, NOTE.D5, NOTE.C5,
      NOTE.D5, 0, NOTE.A5, NOTE.G5,  NOTE.F5, NOTE.D5, NOTE.C5, NOTE.A4,
      NOTE.D5, NOTE.F5, NOTE.A5, NOTE.C6, NOTE.A5, 0, NOTE.G5, NOTE.F5,
      NOTE.D5, NOTE.F5, NOTE.G5, NOTE.A5, NOTE.F5, 0, NOTE.D5, 0,
      NOTE.G5, NOTE.A5, NOTE.C6, 0,  NOTE.D6, NOTE.C6, NOTE.A5, NOTE.G5,
      NOTE.F5, NOTE.G5, NOTE.A5, NOTE.C6, NOTE.A5, 0, NOTE.G5, 0,
      NOTE.A5, NOTE.G5, NOTE.F5, NOTE.D5, NOTE.C5, NOTE.D5, NOTE.F5, NOTE.G5,
      NOTE.A5, 0, NOTE.C6, 0,        NOTE.D6, 0, NOTE.A5, 0,
    ],
    kick:  [1,0,0,1, 1,0,0,0, 1,0,1,0, 1,0,1,0],
    snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,0],
    wood:  [0,1,0,0, 0,0,1,0, 0,1,0,0, 0,0,1,1],
    hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
  },
};

class WulinSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.echoIn = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.bgmEnabled = localStorage.getItem('frog_wulin_bgm') !== 'off';
    this.bgmTheme = 'lobby';
    this.bgmRunning = false;
    this.bgmTimer = null;
    this.nextNoteTime = 0;
    this.stepIndex = 0;
    this.duckUntil = 0;
    this.wasRunningBeforeHide = false;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.wasRunningBeforeHide = this.bgmRunning;
        this.stopBGM();
      } else if (this.wasRunningBeforeHide && this.bgmEnabled && !this.muted) {
        this.startBGM();
      }
    });
  }

  _ensureGraph() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
    }
    if (!this.masterGain) {
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.92;
      this.masterGain.connect(comp);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 1.0;
      this.sfxGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = BGM_THEMES[this.bgmTheme].volume;
      this.bgmGain.connect(this.masterGain);

      // 賽博江湖空靈古箏延遲回音匯流排
      const delay = this.ctx.createDelay(0.6);
      delay.delayTime.value = 0.24;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.28;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.34;

      this.echoIn = this.ctx.createGain();
      this.echoIn.connect(this.bgmGain); // dry
      this.echoIn.connect(delay);
      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      lp.connect(wet);
      wet.connect(this.bgmGain);

      // 共用白噪音取樣緩衝（鼓與刀光共用，零 GC 負擔）
      const len = Math.floor(this.ctx.sampleRate * 0.5);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    return true;
  }

  unlock() {
    if (!this._ensureGraph()) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.bgmEnabled && !this.muted && !this.bgmRunning && !document.hidden) {
      this.startBGM();
    }
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.92, this.ctx.currentTime, 0.03);
    }
    if (this.muted) {
      this.stopBGM();
    } else if (this.bgmEnabled) {
      this.startBGM();
    }
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = Boolean(enabled);
    try { localStorage.setItem('frog_wulin_bgm', this.bgmEnabled ? 'on' : 'off'); } catch {}
    if (this.bgmEnabled && !this.muted) {
      this.unlock();
      this.startBGM();
    } else {
      this.stopBGM();
    }
  }

  setBgmTheme(themeName) {
    if (!BGM_THEMES[themeName]) return;
    if (this.bgmTheme === themeName) return;
    this.bgmTheme = themeName;
    if (this.bgmGain && this.ctx && this.ctx.currentTime > this.duckUntil) {
      this.bgmGain.gain.setTargetAtTime(BGM_THEMES[themeName].volume, this.ctx.currentTime, 0.25);
    }
  }

  // 重大音效觸發時自動壓低背景音樂（Auto-Ducking），音效過後滑順回升
  duckBgm(factor = 0.28, durationSec = 0.9) {
    if (!this.bgmGain || !this.ctx || !this.bgmRunning) return;
    const now = this.ctx.currentTime;
    const baseVol = BGM_THEMES[this.bgmTheme].volume;
    this.duckUntil = Math.max(this.duckUntil, now + durationSec);
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setTargetAtTime(baseVol * factor, now, 0.03);
    this.bgmGain.gain.setTargetAtTime(baseVol, now + durationSec, 0.28);
  }

  startBGM() {
    if (this.bgmRunning || !this.bgmEnabled || this.muted) return;
    if (!this._ensureGraph()) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.bgmRunning = true;
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    this.bgmGain.gain.setTargetAtTime(BGM_THEMES[this.bgmTheme].volume, this.ctx.currentTime, 0.18);

    const scheduleAheadSec = 0.16;
    this.bgmTimer = setInterval(() => {
      if (!this.bgmRunning || !this.ctx || this.ctx.state !== 'running') return;
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadSec) {
        this._scheduleStep(this.stepIndex, this.nextNoteTime);
        const bpm = BGM_THEMES[this.bgmTheme].bpm;
        const stepDur = (60 / bpm) / 4; // 16 分音符
        this.nextNoteTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 64;
      }
    }, 45);
  }

  stopBGM() {
    this.bgmRunning = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
    }
  }

  _scheduleStep(step, t) {
    const theme = BGM_THEMES[this.bgmTheme];
    const bar = Math.floor(step / 16);
    const beat16 = step % 16;

    // 1. 江湖氛圍合成器墊底和弦（每小節第 0 步長鳴）
    if (beat16 === 0) {
      const chord = theme.chords[bar % theme.chords.length];
      const barDur = (60 / theme.bpm) * 4;
      this._playPad(chord, t, barDur, this.bgmTheme === 'lobby' ? 0.055 : 0.042);
    }

    // 2. 賽博貝斯線
    const bassFreq = theme.bass[step % theme.bass.length];
    if (bassFreq) {
      this._playSynthBass(bassFreq, t, this.bgmTheme === 'climax' ? 0.14 : 0.22, this.bgmTheme === 'lobby' ? 0.11 : 0.15);
    }

    // 3. 電音古箏五聲主旋律
    const gzFreq = theme.guzheng[step % theme.guzheng.length];
    if (gzFreq) {
      this._playGuzheng(gzFreq, t, this.bgmTheme === 'lobby' ? 0.55 : 0.34, this.bgmTheme === 'climax' ? 0.13 : 0.11);
    }

    // 4. 節奏打擊樂（大鼓 / 軍鼓 / 竹木魚 / 閉合鈸）
    if (theme.kick[beat16]) this._playKick(t, this.bgmTheme === 'lobby' ? 0.12 : 0.22);
    if (theme.snare[beat16]) this._playSnare(t, 0.11);
    if (theme.wood[beat16]) this._playWoodblock(t, beat16 % 4 === 2 ? 780 : 960, 0.065);
    if (theme.hat[beat16]) this._playHat(t, this.bgmTheme === 'lobby' ? 0.022 : 0.036);
  }

  _playGuzheng(freq, t, dur, vol) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2.002, t); // 清脆八度泛音

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5400, freq * 6), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.26;
    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(this.echoIn);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.03);
    osc2.stop(t + dur + 0.03);
  }

  _playSynthBass(freq, t, dur, vol) {
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    sub.frequency.setValueAtTime(freq, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.exponentialRampToValueAtTime(140, t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);

    osc.start(t);
    sub.start(t);
    osc.stop(t + dur + 0.02);
    sub.stop(t + dur + 0.02);
  }

  _playPad(freqs, t, dur, vol) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 920;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.35);
    gain.gain.setValueAtTime(vol * 0.85, t + Math.max(0.4, dur - 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    filter.connect(gain);
    gain.connect(this.bgmGain);

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }
  }

  _playKick(t, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.13);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  _playSnare(t, vol) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.bgmGain);
    src.start(t);
    src.stop(t + 0.12);
  }

  _playWoodblock(t, freq, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.045);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  _playHat(t, vol) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.bgmGain);
    src.start(t);
    src.stop(t + 0.04);
  }

  // === 互動事件音效 ===
  _tone(freq, dur, type = 'sine', vol = 0.16, delay = 0, freqEnd = null) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noise(dur, vol = 0.14, delay = 0, highpass = 800) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + Math.min(0.49, dur + 0.02));
  }

  playClick() {
    this._tone(660, 0.06, 'triangle', 0.1, 0, 880);
  }

  playGoldBall(isYang) {
    const base = isYang ? 523.25 : 392.0;
    this._tone(base, 0.35, 'sine', 0.18, 0, base * 1.02);
    this._tone(base * 1.5, 0.3, 'triangle', 0.12, 0.05);
    this._tone(base * 2, 0.25, 'sine', 0.09, 0.12);
  }

  playLock() {
    this._noise(0.14, 0.11, 0, 2400);
    this._tone(900, 0.14, 'sawtooth', 0.09, 0, 1800);
    this._tone(587.33, 0.12, 'triangle', 0.13, 0.06);
  }

  playRevealFist() {
    this.duckBgm(0.38, 0.65);
    this._tone(130, 0.22, 'sine', 0.26, 0, 52);
    this._noise(0.12, 0.13, 0.02, 1200);
    this._tone(440, 0.16, 'triangle', 0.14, 0.08, 660);
  }

  playManualBreakout(isReversal = false, category = 'reverse') {
    this.duckBgm(0.18, 1.35);
    // 超必殺重低音衝擊波 (Sub-Bass Impact Drop)
    this._tone(160, 0.42, 'sine', 0.28, 0, 38);
    this._noise(0.28, 0.22, 0.02, 1400);

    if (category === 'attack') {
      // 暴擊奪令系：雷鳴劍氣＋重砲爆發
      this._tone(240, 0.36, 'sawtooth', 0.18, 0.04, 52);
      [440, 587.33, 698.46, 880, 1174.66].forEach((f, i) => this._tone(f, 0.2, 'sawtooth', 0.11, i * 0.036));
    } else if (category === 'defense') {
      // 護體反制系：金鐘梵音共鳴＋清亮氣盾
      this._tone(523.25, 0.55, 'sine', 0.18, 0.03);
      this._tone(783.99, 0.48, 'triangle', 0.14, 0.07);
      this._tone(1046.5, 0.42, 'sine', 0.11, 0.12);
    } else if (category === 'trick') {
      // 詭計干擾系：急促詭譎古箏琶音＋電音滑音
      [587.33, 523.25, 698.46, 880, 1046.5, 1396.9].forEach((f, i) => this._tone(f, 0.18, 'triangle', 0.13, i * 0.032));
      this._tone(920, 0.28, 'sawtooth', 0.1, 0.14, 240);
    } else {
      // 逆轉變招系：乾坤顛倒掃頻＋五聲急奏
      this._tone(220, 0.34, 'sawtooth', 0.14, 0.02, 880);
      const pentatonic = isReversal
        ? [392, 440, 523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [329.63, 392, 493.88, 587.33, 783.99];
      pentatonic.forEach((f, idx) => this._tone(f, 0.22, 'triangle', 0.14, idx * 0.038));
    }
  }

  playDoubleJoker() {
    this.duckBgm(0.2, 1.15);
    this._tone(220, 0.5, 'sawtooth', 0.22, 0, 40);
    this._noise(0.45, 0.26, 0.02, 300);
    this._tone(880, 0.18, 'square', 0.12, 0.1, 220);
  }

  playHeartBreak(isKO = false) {
    this.duckBgm(0.25, 0.95);
    this._tone(220, 0.26, 'sine', 0.16, 0, 520);
    this._tone(110, 0.35, 'sawtooth', 0.22, 0.26, 38);
    this._noise(0.28, 0.22, 0.26, 700);
    if (isKO) {
      this._tone(180, 0.45, 'square', 0.16, 0.34, 48);
    }
  }

  playTokenWin() {
    this.duckBgm(0.42, 0.7);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this._tone(f, 0.18, 'triangle', 0.14, i * 0.065));
  }

  playVictory() {
    this.duckBgm(0.18, 1.6);
    const melody = [523.25, 587.33, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    melody.forEach((f, i) => {
      this._tone(f, i === melody.length - 1 ? 0.55 : 0.18, 'triangle', 0.16, i * 0.09);
      this._tone(f / 2, 0.2, 'sine', 0.09, i * 0.09);
    });
  }
}

export const sound = new WulinSoundEngine();
