// 《青蛙武林野球拳》Canvas 刀光斬擊、秘笈破框與愛心膨脹爆裂特效引擎

class WulinFXEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.particles = [];
    this.rings = [];
    this.slashes = [];
    this.rafId = null;
  }

  init() {
    if (this.canvas) return;
    const c = document.createElement('canvas');
    c.id = 'wulin-fx-canvas';
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:85;';
    document.body.appendChild(c);
    this.canvas = c;
    this.ctx = c.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _startLoop() {
    if (this.rafId) return;
    const tick = () => {
      const ctx = this.ctx;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // Rings
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.radius += r.speed;
        r.alpha *= 0.91;
        if (r.alpha < 0.02) {
          this.rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = r.lineWidth;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.restore();
      }

      // Slashes
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        const s = this.slashes[i];
        s.progress += 0.11;
        s.alpha = Math.max(0, 1 - Math.max(0, s.progress - 0.35) * 1.5);
        if (s.alpha <= 0.02) {
          this.slashes.splice(i, 1);
          continue;
        }
        const curLen = Math.min(1, s.progress * 2.2);
        const x2 = s.x1 + (s.x2 - s.x1) * curLen;
        const y2 = s.y1 + (s.y2 - s.y1) * curLen;
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width * s.alpha;
        ctx.lineCap = 'round';
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, s.width * 0.35 * s.alpha);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.985;
        p.alpha -= p.decay;
        p.rot += p.vrot;
        if (p.alpha <= 0.02) {
          this.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.text) {
          ctx.font = `900 ${p.size}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.fillText(p.text, 0, 0);
        } else {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        }
        ctx.restore();
      }

      if (this.particles.length === 0 && this.rings.length === 0 && this.slashes.length === 0) {
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  burst(x, y, color = '#22d3ee', count = 28, texts = null) {
    this.init();
    this.rings.push({ x, y, radius: 12, speed: 9.5, alpha: 0.95, color, lineWidth: 5 });
    this.rings.push({ x, y, radius: 4, speed: 6, alpha: 0.7, color: '#ffffff', lineWidth: 2.5 });
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 3.5 + Math.random() * 8.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2,
        gravity: 0.22,
        size: texts ? 16 + Math.random() * 12 : 6 + Math.random() * 6,
        color: i % 3 === 0 ? '#ffffff' : color,
        alpha: 1,
        decay: 0.018 + Math.random() * 0.014,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.2,
        text: texts ? texts[i % texts.length] : null,
      });
    }
    this._startLoop();
  }

  slash(color = '#22d3ee', doubleCross = true) {
    this.init();
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.slashes.push({
      x1: w * 0.12,
      y1: h * 0.62,
      x2: w * 0.88,
      y2: h * 0.28,
      color,
      width: 11,
      progress: 0,
      alpha: 1,
    });
    if (doubleCross) {
      this.slashes.push({
        x1: w * 0.85,
        y1: h * 0.66,
        x2: w * 0.15,
        y2: h * 0.3,
        color: '#facc15',
        width: 8,
        progress: -0.18,
        alpha: 1,
      });
    }
    this.burst(w * 0.5, h * 0.45, color, 26);
    this._startLoop();
  }

  doubleJokerExplosion() {
    this.init();
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.44;
    this.slash('#a855f7', true);
    this.burst(cx, cy, '#a855f7', 34, ['🐸', '⚡', '💥']);
    this.burst(cx, cy, '#facc15', 22);
    this.screenShake(true);
  }

  victoryConfetti() {
    this.init();
    const w = window.innerWidth;
    const colors = ['#facc15', '#22d3ee', '#f43f5e', '#a855f7', '#34d399'];
    for (let i = 0; i < 60; i++) {
      this.particles.push({
        x: Math.random() * w,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 4,
        vy: 3 + Math.random() * 5,
        gravity: 0.08,
        size: 10 + Math.random() * 10,
        color: colors[i % colors.length],
        alpha: 1,
        decay: 0.006,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.18,
        text: i % 5 === 0 ? '🏅' : (i % 7 === 0 ? '🐸' : null),
      });
    }
    this._startLoop();
  }

  screenShake(heavy = false) {
    document.body.classList.remove('fx-shake', 'fx-shake-heavy');
    void document.body.offsetWidth;
    document.body.classList.add(heavy ? 'fx-shake-heavy' : 'fx-shake');
    setTimeout(() => document.body.classList.remove('fx-shake', 'fx-shake-heavy'), 480);
  }

  // 經典「扣一命愛心膨脹爆炸」DOM + Canvas 雙重特效
  heartExplode(label = '扣 1 條命', isKO = false) {
    this.init();
    const existing = document.getElementById('heart-explode-overlay');
    if (existing) existing.remove();

    const wrap = document.createElement('div');
    wrap.id = 'heart-explode-overlay';
    wrap.className = 'heart-explode-overlay';
    wrap.innerHTML = `
      <div class="heart-stage">
        <div class="heart-whole">❤️</div>
        <div class="heart-half heart-left">💔</div>
        <div class="heart-half heart-right">💔</div>
        <div class="heart-label ${isKO ? 'is-ko' : ''}">${label}</div>
      </div>
    `;
    document.body.appendChild(wrap);

    setTimeout(() => {
      wrap.classList.add('bursting');
      const cx = window.innerWidth * 0.5;
      const cy = window.innerHeight * 0.45;
      this.burst(cx, cy, isKO ? '#facc15' : '#f43f5e', 30, ['💔', '❤️', isKO ? '💥' : '-1']);
      this.screenShake(isKO);
    }, 360);

    setTimeout(() => {
      wrap.classList.add('fading');
      setTimeout(() => wrap.remove(), 260);
    }, 1050);
  }

  // 金庸秘笈破框登場斬擊橫幅
  showManualBanner(playerName, manual, isReversal = false) {
    this.init();
    const existing = document.getElementById('manual-banner-overlay');
    if (existing) existing.remove();

    this.slash(manual.color || '#22d3ee', isReversal);

    const el = document.createElement('div');
    el.id = 'manual-banner-overlay';
    el.className = 'manual-banner-overlay';
    el.style.setProperty('--m-color', manual.color || '#22d3ee');
    el.innerHTML = `
      <div class="manual-banner-card">
        <div class="mb-top">
          <span class="mb-player">${playerName} 發動絕學</span>
          ${isReversal ? '<span class="mb-rev">⚡ 局勢大逆轉！</span>' : ''}
        </div>
        <div class="mb-title">${manual.emoji} ${manual.name}</div>
        <div class="mb-origin">${manual.origin}</div>
        <div class="mb-quote">${manual.quote}</div>
      </div>
    `;
    document.body.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 240);
    }, 1280);
  }
}

export const fx = new WulinFXEngine();
