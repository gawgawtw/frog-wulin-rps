// 《青蛙武林野球拳》Web Audio API 賽博武俠合成音效引擎（零外部音檔）

class WulinSoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = Boolean(m);
  }

  _tone(freq, dur, type = 'sine', vol = 0.14, delay = 0, freqEnd = null) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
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
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noise(dur, vol = 0.12, delay = 0, highpass = 800) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playClick() {
    this._tone(660, 0.06, 'triangle', 0.09, 0, 880);
  }

  // 執金球人宣告陰陽：金鐘震盪＋五聲和鳴
  playGoldBall(isYang) {
    const base = isYang ? 523.25 : 392.0; // C5 or G4
    this._tone(base, 0.35, 'sine', 0.16, 0, base * 1.02);
    this._tone(base * 1.5, 0.3, 'triangle', 0.11, 0.05);
    this._tone(base * 2, 0.25, 'sine', 0.08, 0.12);
  }

  // 拔劍鎖定出招
  playLock() {
    this._noise(0.14, 0.1, 0, 2400);
    this._tone(900, 0.14, 'sawtooth', 0.08, 0, 1800);
    this._tone(587.33, 0.12, 'triangle', 0.12, 0.06);
  }

  // 第一段亮拳鼓聲
  playRevealFist() {
    this._tone(130, 0.22, 'sine', 0.24, 0, 52);
    this._noise(0.12, 0.12, 0.02, 1200);
    this._tone(440, 0.16, 'triangle', 0.12, 0.08, 660);
  }

  // 第二段金庸秘笈破框：古箏五聲急琶音＋刀光斬擊
  playManualBreakout(isReversal = false) {
    const pentatonic = isReversal
      ? [392, 440, 523.25, 659.25, 783.99, 1046.5]
      : [329.63, 392, 493.88, 587.33];
    pentatonic.forEach((f, idx) => {
      this._tone(f, 0.22, 'triangle', 0.12, idx * 0.042);
    });
    this._noise(0.18, 0.15, 0.06, 2000);
    if (isReversal) {
      this._tone(140, 0.32, 'sawtooth', 0.14, 0.18, 55);
    }
  }

  // 雙鬼相撞炸雷
  playDoubleJoker() {
    this._tone(220, 0.5, 'sawtooth', 0.2, 0, 40);
    this._noise(0.45, 0.24, 0.02, 300);
    this._tone(880, 0.18, 'square', 0.1, 0.1, 220);
  }

  // 扣命愛心膨脹爆炸
  playHeartBreak(isKO = false) {
    // 充氣膨脹音 -> 爆裂碎心
    this._tone(220, 0.26, 'sine', 0.14, 0, 520);
    this._tone(110, 0.35, 'sawtooth', 0.2, 0.26, 38);
    this._noise(0.28, 0.2, 0.26, 700);
    if (isKO) {
      this._tone(180, 0.45, 'square', 0.14, 0.34, 48);
    }
  }

  // 奪得武林令 / 空城計獎勵
  playTokenWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this._tone(f, 0.18, 'triangle', 0.12, i * 0.065));
  }

  // 青蛙武林盟主登基
  playVictory() {
    const melody = [523.25, 587.33, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    melody.forEach((f, i) => {
      this._tone(f, i === melody.length - 1 ? 0.55 : 0.18, 'triangle', 0.14, i * 0.09);
      this._tone(f / 2, 0.2, 'sine', 0.08, i * 0.09);
    });
  }
}

export const sound = new WulinSoundEngine();
