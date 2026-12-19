// 《青蛙武林野球拳》超華麗格鬥奧義級 Canvas ＋ DOM 特效引擎 (v1.5)
// 漫畫集中線、反白衝擊幀、閃電鏈、裂地紋、巨龍光軌、八卦法陣、彩虹六脈砲、日冕爆裂、全 24 招超必殺！

class WulinFXEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.particles = [];
    this.rings = [];
    this.slashes = [];
    this.beams = [];
    this.vortexes = [];
    this.bolts = [];       // 鋸齒霓虹閃電鏈
    this.speedlines = [];  // 漫畫熱血集中線
    this.flashes = [];     // 全螢幕反白/染色衝擊閃光
    this.waves = [];       // 動態正弦音波
    this.dragons = [];     // 多節發光神龍軌跡
    this.cracks = [];      // 螢幕碎裂蜘蛛裂痕
    this.rafId = null;
  }

  init() {
    if (this.canvas) return;
    const c = document.createElement('canvas');
    c.id = 'wulin-fx-canvas';
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:96;';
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

      // 0. 全螢幕染色與反白衝擊閃光 (Impact Frame)
      for (let i = this.flashes.length - 1; i >= 0; i--) {
        const f = this.flashes[i];
        f.age++;
        const life = 1 - f.age / f.maxAge;
        if (life <= 0) { this.flashes.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = f.alpha * life * life;
        if (f.radial) {
          const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, Math.max(w, h) * 0.75);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.35, f.color);
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = f.color;
        }
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 1. 漫畫熱血集中線 (Anime Speedlines)
      for (let i = this.speedlines.length - 1; i >= 0; i--) {
        const sl = this.speedlines[i];
        sl.age++;
        const life = 1 - sl.age / sl.maxAge;
        if (life <= 0) { this.speedlines.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(w * 0.5, h * 0.46);
        ctx.rotate(sl.rot + sl.age * sl.spin);
        ctx.globalAlpha = Math.min(0.85, life * 1.3);
        ctx.strokeStyle = sl.color;
        ctx.shadowColor = sl.color;
        ctx.shadowBlur = 12;
        const maxR = Math.hypot(w, h) * 0.72;
        for (let k = 0; k < sl.count; k++) {
          const ang = (Math.PI * 2 * k) / sl.count + (k % 3) * 0.04;
          const inner = (sl.innerR || 110) + ((k * 37 + sl.age * 11) % 90);
          ctx.lineWidth = (k % 4 === 0) ? 4.2 : 1.8;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
          ctx.lineTo(Math.cos(ang) * maxR, Math.sin(ang) * maxR);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. 動態正弦音波 (碧海潮生曲 / 金鐘音波)
      for (let i = this.waves.length - 1; i >= 0; i--) {
        const wv = this.waves[i];
        wv.age++;
        const life = 1 - wv.age / wv.maxAge;
        if (life <= 0) { this.waves.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 1.4);
        ctx.strokeStyle = wv.color;
        ctx.shadowColor = wv.color;
        ctx.shadowBlur = 18;
        ctx.lineWidth = wv.width;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 12) {
          const y = wv.y + Math.sin(x * wv.freq + wv.age * wv.speed + wv.phase) * wv.amp * Math.sin((x / w) * Math.PI);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 3. 巨型法陣與星軌漩渦
      for (let i = this.vortexes.length - 1; i >= 0; i--) {
        const v = this.vortexes[i];
        v.age += 1;
        v.rot += v.spin;
        const life = 1 - v.age / v.maxAge;
        if (life <= 0) { this.vortexes.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(v.x, v.y);
        ctx.rotate(v.rot);
        ctx.globalAlpha = Math.min(1, life * 1.5);
        ctx.strokeStyle = v.color;
        ctx.shadowColor = v.color;
        ctx.shadowBlur = 24;
        ctx.lineWidth = v.lineWidth;
        const r = v.radius * (v.shrink ? (0.28 + life * 0.95) : (0.55 + (1 - life) * 0.95));

        if (v.polygon) {
          ctx.beginPath();
          for (let s = 0; s <= v.polygon; s++) {
            const ang = (Math.PI * 2 * s) / v.polygon;
            const px = Math.cos(ang) * r;
            const py = Math.sin(ang) * r;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        for (let a = 0; a < v.arms; a++) {
          const ang = (Math.PI * 2 * a) / v.arms;
          ctx.beginPath();
          ctx.arc(0, 0, r, ang, ang + v.arcLen);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. 發光多節神龍 (降龍十八掌 / 北冥巨龍)
      for (let i = this.dragons.length - 1; i >= 0; i--) {
        const dr = this.dragons[i];
        dr.age++;
        const p = dr.age / dr.maxAge;
        if (p >= 1) { this.dragons.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.sin(p * Math.PI);
        const segs = 22;
        for (let s = 0; s < segs; s++) {
          const t = Math.max(0, p - s * 0.025);
          const x = w * 0.5 + Math.sin(t * Math.PI * 3.2 + dr.phase) * (w * 0.34);
          const y = h * (1.05 - t * 1.25);
          const rad = (segs - s) * 1.45 + 5;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fillStyle = s % 2 === 0 ? dr.color1 : dr.color2;
          ctx.shadowColor = dr.color1;
          ctx.shadowBlur = 24;
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. 螢幕空間碎裂裂痕 (獨孤九劍 / 降龍 / 蛤蟆功)
      for (let i = this.cracks.length - 1; i >= 0; i--) {
        const cr = this.cracks[i];
        cr.age++;
        const life = 1 - cr.age / cr.maxAge;
        if (life <= 0) { this.cracks.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 1.6);
        ctx.strokeStyle = cr.color;
        ctx.shadowColor = cr.color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = cr.width * life;
        ctx.beginPath();
        cr.pts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        });
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, cr.width * 0.35 * life);
        ctx.stroke();
        ctx.restore();
      }

      // 6. 震盪衝擊波與法陣光環
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        if (r.delay > 0) { r.delay--; continue; }
        r.radius += r.speed;
        r.alpha *= r.fade || 0.92;
        if (r.alpha < 0.02) { this.rings.splice(i, 1); continue; }
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = r.lineWidth;
        if (r.dash) ctx.setLineDash(r.dash);
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 24;
        ctx.stroke();
        ctx.restore();
      }

      // 7. 超粗雷射劍氣與貫天光柱
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        if (b.delay > 0) { b.delay--; continue; }
        b.age += 1;
        const life = 1 - b.age / b.maxAge;
        if (life <= 0) { this.beams.splice(i, 1); continue; }
        const grow = Math.min(1, b.age / Math.max(3, b.growFrames || 4));
        const x2 = b.x1 + (b.x2 - b.x1) * grow;
        const y2 = b.y1 + (b.y2 - b.y1) * grow;
        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 1.7);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * (0.4 + 0.6 * life);
        ctx.lineCap = 'round';
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 32;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(2, b.width * 0.42 * life);
        ctx.stroke();
        ctx.restore();
      }

      // 8. 鋸齒霓虹閃電鏈
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const bl = this.bolts[i];
        if (bl.delay > 0) { bl.delay--; continue; }
        bl.age++;
        const life = 1 - bl.age / bl.maxAge;
        if (life <= 0) { this.bolts.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 1.8);
        ctx.strokeStyle = bl.color;
        ctx.shadowColor = bl.color;
        ctx.shadowBlur = 22;
        ctx.lineWidth = bl.width * life;
        ctx.beginPath();
        const steps = 10;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const jitter = (s === 0 || s === steps) ? 0 : (Math.random() - 0.5) * bl.jag;
          const px = bl.x1 + (bl.x2 - bl.x1) * t + jitter;
          const py = bl.y1 + (bl.y2 - bl.y1) * t + jitter;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.2, bl.width * 0.35 * life);
        ctx.stroke();
        ctx.restore();
      }

      // 9. 刀光劍氣與巨爪撕裂
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        const s = this.slashes[i];
        if (s.delay > 0) { s.delay--; continue; }
        s.progress += s.speed || 0.12;
        s.alpha = Math.max(0, 1 - Math.max(0, s.progress - 0.35) * 1.35);
        if (s.alpha <= 0.02) { this.slashes.splice(i, 1); continue; }
        const curLen = Math.min(1, s.progress * 2.4);
        const x2 = s.x1 + (s.x2 - s.x1) * curLen;
        const y2 = s.y1 + (s.y2 - s.y1) * curLen;
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width * s.alpha;
        ctx.lineCap = 'round';
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 28;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(2, s.width * 0.38 * s.alpha);
        ctx.stroke();
        ctx.restore();
      }

      // 10. 滿天華麗粒子（帶拖尾發光！）
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        if (p.delay > 0) { p.delay--; continue; }
        if (p.attractTo) {
          const dx = p.attractTo.x - p.x;
          const dy = p.attractTo.y - p.y;
          p.vx = p.vx * 0.87 + dx * 0.07;
          p.vy = p.vy * 0.87 + dy * 0.07;
          if (Math.hypot(dx, dy) < 18) p.alpha -= 0.14;
        }
        const prevX = p.x;
        const prevY = p.y;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= p.drag || 0.985;
        p.alpha -= p.decay;
        p.rot += p.vrot;
        if (p.alpha <= 0.02) { this.particles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        if (p.trail) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(2, p.size * 0.45);
          ctx.lineCap = 'round';
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(prevX - p.vx * 1.6, prevY - p.vy * 1.6);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.text) {
          ctx.font = `900 ${p.size}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 16;
          ctx.fillText(p.text, 0, 0);
        } else if (p.shape === 'star') {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          for (let sp = 0; sp < 8; sp++) {
            const r = sp % 2 === 0 ? p.size : p.size * 0.35;
            const a = (Math.PI * sp) / 4;
            if (sp === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 14;
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.58);
        }
        ctx.restore();
      }

      if (
        this.particles.length === 0 &&
        this.rings.length === 0 &&
        this.slashes.length === 0 &&
        this.beams.length === 0 &&
        this.vortexes.length === 0 &&
        this.bolts.length === 0 &&
        this.speedlines.length === 0 &&
        this.flashes.length === 0 &&
        this.waves.length === 0 &&
        this.dragons.length === 0 &&
        this.cracks.length === 0
      ) {
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _flash(color, alpha = 0.55, maxAge = 24, radial = true) {
    this.flashes.push({ color, alpha, age: 0, maxAge, radial });
  }

  _speedlines(color, count = 42, maxAge = 46, spin = 0.015) {
    this.speedlines.push({ color, count, age: 0, maxAge, rot: Math.random() * 6, spin, innerR: 95 });
  }

  _spawnCrackWeb(cx, cy, color, branches = 8) {
    for (let i = 0; i < branches; i++) {
      let x = cx;
      let y = cy;
      let ang = (Math.PI * 2 * i) / branches + (Math.random() - 0.5) * 0.4;
      const pts = [[x, y]];
      for (let seg = 0; seg < 6; seg++) {
        const len = 32 + Math.random() * 44;
        ang += (Math.random() - 0.5) * 0.7;
        x += Math.cos(ang) * len;
        y += Math.sin(ang) * len;
        pts.push([x, y]);
      }
      this.cracks.push({ pts, color, width: 4.5, age: 0, maxAge: 54 });
    }
  }

  burst(x, y, color = '#22d3ee', count = 38, texts = null, opts = {}) {
    this.init();
    this.rings.push({ x, y, radius: 14, speed: 12, alpha: 0.98, color, lineWidth: 7, delay: 0 });
    this.rings.push({ x, y, radius: 6, speed: 8, alpha: 0.85, color: '#ffffff', lineWidth: 3.5, delay: 2 });
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = (opts.speed || 4.5) + Math.random() * (opts.spread || 11.5);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (opts.lift ?? 2.2),
        gravity: opts.gravity ?? 0.2,
        drag: opts.drag ?? 0.982,
        size: texts ? 18 + Math.random() * 18 : 7 + Math.random() * 8,
        color: i % 4 === 0 ? '#ffffff' : (opts.altColor && i % 2 ? opts.altColor : color),
        alpha: 1,
        decay: opts.decay ?? (0.014 + Math.random() * 0.011),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.24,
        text: texts ? texts[i % texts.length] : null,
        shape: opts.shape || (i % 3 === 0 ? 'star' : 'rect'),
        trail: opts.trail ?? !texts,
        delay: 0,
      });
    }
    this._startLoop();
  }

  slash(color = '#22d3ee', doubleCross = true) {
    this.init();
    const w = window.innerWidth;
    const h = window.innerHeight;
    this._flash(color, 0.42, 18);
    this.slashes.push({ x1: w * 0.08, y1: h * 0.65, x2: w * 0.92, y2: h * 0.24, color, width: 16, progress: 0, alpha: 1, delay: 0 });
    if (doubleCross) {
      this.slashes.push({ x1: w * 0.9, y1: h * 0.68, x2: w * 0.1, y2: h * 0.26, color: '#facc15', width: 13, progress: 0, alpha: 1, delay: 4 });
    }
    this.burst(w * 0.5, h * 0.45, color, 34);
    this._startLoop();
  }

  doubleJokerExplosion() {
    this.init();
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.44;
    this._flash('#ffffff', 0.85, 22, false);
    this._speedlines('#a855f7', 52, 54, 0.03);
    this._spawnCrackWeb(cx, cy, '#facc15', 10);
    this.slash('#a855f7', true);
    for (let i = 0; i < 6; i++) {
      this.bolts.push({ x1: cx, y1: cy, x2: Math.random() * window.innerWidth, y2: Math.random() * window.innerHeight, color: i % 2 ? '#a855f7' : '#facc15', width: 7, jag: 42, age: 0, maxAge: 28, delay: i * 2 });
    }
    this.burst(cx, cy, '#a855f7', 48, ['🐸', '⚡', '💥'], { altColor: '#facc15' });
    this.screenShake(true);
  }

  victoryConfetti() {
    this.init();
    const w = window.innerWidth;
    const colors = ['#facc15', '#22d3ee', '#f43f5e', '#a855f7', '#34d399'];
    for (let i = 0; i < 85; i++) {
      this.particles.push({
        x: Math.random() * w,
        y: -20 - Math.random() * 180,
        vx: (Math.random() - 0.5) * 5,
        vy: 3.5 + Math.random() * 6,
        gravity: 0.08,
        size: 11 + Math.random() * 12,
        color: colors[i % colors.length],
        alpha: 1,
        decay: 0.0055,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.2,
        text: i % 5 === 0 ? '🏅' : (i % 8 === 0 ? '🐸' : null),
        shape: 'star',
        delay: 0,
      });
    }
    this._startLoop();
  }

  screenShake(heavy = false) {
    document.body.classList.remove('fx-shake', 'fx-shake-heavy');
    void document.body.offsetWidth;
    document.body.classList.add(heavy ? 'fx-shake-heavy' : 'fx-shake');
    setTimeout(() => document.body.classList.remove('fx-shake', 'fx-shake-heavy'), 540);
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
      this._flash(isKO ? '#facc15' : '#f43f5e', 0.5, 22);
      this.burst(cx, cy, isKO ? '#facc15' : '#f43f5e', 40, ['💔', '❤️', isKO ? '💥' : '-1']);
      this.screenShake(isKO);
    }, 360);

    setTimeout(() => {
      wrap.classList.add('fading');
      setTimeout(() => wrap.remove(), 260);
    }, 1080);
  }

  // 🎭 空城計虛招大成慶祝特效
  playFeintWinFX(playerName) {
    this.init();
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.44;
    this._flash('#facc15', 0.48, 22);
    this._speedlines('#facc15', 38, 42, 0.02);
    this.burst(cx, cy, '#facc15', 42, ['🎭', '✨', '🏅'], { altColor: '#22d3ee' });
    this._showCallout({
      playerName,
      badge: '🎭 空城計大成！',
      title: '虛招騙倒全場',
      origin: '省下真秘笈照樣贏：+1 令・補抽秘笈',
      quote: '「兵不厭詐，這手空牌就把你們全唬住啦！」',
      emblem: '🎭',
      emblemAnim: 'move-anim-dash',
      color: '#facc15',
      duration: 1450,
    });
  }

  // === 全 24 種金庸武學「格鬥遊戲奧義級」超華麗專屬招式動畫 ===
  playManualMoveFX(manualId, playerName, manual, isReversal = false) {
    this.init();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w * 0.5;
    const cy = h * 0.46;
    const color = manual?.color || '#22d3ee';
    let emblemAnim = 'move-anim-pulse';
    let emblemText = manual?.emoji || '⚡';
    let bgSvg = '';

    // 共通漫畫衝擊幀閃白＋背景熱血集中線
    this._flash('#ffffff', 0.52, 10, false);
    this._flash(color, 0.58, 34, true);
    this._speedlines(color, 46, 54, isReversal ? -0.025 : 0.02);

    switch (manualId) {
      // === ⚡ 逆轉變招系 ===
      case 'douzhuan': // 斗轉星移：雙層銀河星盤逆轉＋36 顆流光彗星＋星爆閃電！
        emblemAnim = 'move-anim-spin-rev';
        emblemText = '🌌';
        this.vortexes.push({ x: cx, y: cy, radius: 190, arms: 6, arcLen: 0.9, rot: 0, spin: -0.18, age: 0, maxAge: 62, color: '#38bdf8', lineWidth: 7, polygon: 8 });
        this.vortexes.push({ x: cx, y: cy, radius: 130, arms: 4, arcLen: 1.2, rot: 1, spin: 0.24, age: 0, maxAge: 62, color: '#c084fc', lineWidth: 5, shrink: true });
        this.vortexes.push({ x: cx, y: cy, radius: 245, arms: 3, arcLen: 1.4, rot: 2, spin: -0.12, age: 0, maxAge: 62, color: '#facc15', lineWidth: 4 });
        for (let i = 0; i < 6; i++) {
          this.bolts.push({ x1: cx, y1: cy, x2: Math.random() * w, y2: Math.random() * h, color: '#38bdf8', width: 6, jag: 45, age: 0, maxAge: 28, delay: i * 3 });
        }
        this.burst(cx, cy, '#38bdf8', 56, ['✦', '★', '🌌', '逆轉!'], { altColor: '#c084fc', gravity: 0.01, speed: 5, spread: 13 });
        this.screenShake(true);
        break;

      case 'qiankun': // 乾坤大挪移：巨型立體八卦太極雙龍陣顛倒翻轉＋黑白神雷！
        emblemAnim = 'move-anim-flip';
        emblemText = '☯️';
        this.vortexes.push({ x: cx, y: cy, radius: 185, arms: 2, arcLen: 2.5, rot: 0, spin: 0.22, age: 0, maxAge: 60, color: '#f8fafc', lineWidth: 11, polygon: 8 });
        this.vortexes.push({ x: cx, y: cy, radius: 185, arms: 2, arcLen: 2.5, rot: Math.PI, spin: 0.22, age: 0, maxAge: 60, color: '#818cf8', lineWidth: 11 });
        for (let i = 0; i < 8; i++) {
          this.bolts.push({ x1: i % 2 ? 0 : w, y1: h * (0.2 + i * 0.08), x2: cx, y2: cy, color: i % 2 ? '#ffffff' : '#818cf8', width: 6, jag: 38, age: 0, maxAge: 32, delay: i * 2 });
        }
        this.burst(cx, cy, '#818cf8', 46, ['☀️', '🌑', '☯️'], { altColor: '#ffffff', gravity: 0.02 });
        this.screenShake(true);
        break;

      case 'zuoyou': // 左右互搏：雙色巨型光砲左右極速對撞＋雙重超新星大爆炸！
        emblemAnim = 'move-anim-double';
        emblemText = '👐⚡';
        this.beams.push({ x1: 0, y1: cy - 28, x2: cx, y2: cy, color: '#22d3ee', width: 34, age: 0, maxAge: 36, growFrames: 5, delay: 0 });
        this.beams.push({ x1: w, y1: cy + 28, x2: cx, y2: cy, color: '#facc15', width: 34, age: 0, maxAge: 36, growFrames: 5, delay: 0 });
        this.rings.push({ x: cx, y: cy, radius: 20, speed: 15, alpha: 1, color: '#22d3ee', lineWidth: 9, delay: 4 });
        this.rings.push({ x: cx, y: cy, radius: 20, speed: 11, alpha: 1, color: '#facc15', lineWidth: 8, delay: 7 });
        this.burst(cx, cy, '#22d3ee', 52, ['✊', '✌️', '🖐️', '💥'], { altColor: '#facc15', speed: 6, spread: 13 });
        this.screenShake(true);
        break;

      case 'taiji': // 太極拳：巨型青白旋轉柔盾吸收紅光 → 反噴龜派氣功級黃金衝天砲！
        emblemAnim = 'move-anim-spin';
        emblemText = '🌀☯️';
        this.vortexes.push({ x: cx, y: cy, radius: 165, arms: 2, arcLen: 2.7, rot: 0, spin: 0.16, age: 0, maxAge: 62, color: '#67e8f9', lineWidth: 10 });
        this.vortexes.push({ x: cx, y: cy, radius: 115, arms: 2, arcLen: 2.7, rot: Math.PI, spin: -0.16, age: 0, maxAge: 62, color: '#f8fafc', lineWidth: 7 });
        this.beams.push({ x1: cx, y1: cy, x2: cx, y2: 0, color: '#facc15', width: 46, age: 0, maxAge: 42, growFrames: 6, delay: 12 });
        this.rings.push({ x: cx, y: cy, radius: 24, speed: 12, alpha: 1, color: '#facc15', lineWidth: 8, delay: 12 });
        this.burst(cx, cy, '#67e8f9', 44, ['🌀', '☯️', '反彈!'], { altColor: '#facc15', gravity: 0.02 });
        this.screenShake(true);
        break;

      case 'dugu': // 獨孤九劍：18 道光速交錯斬擊＋空間碎裂裂痕＋最終黃金貫天太虛巨劍！
        emblemAnim = 'move-anim-slam';
        emblemText = '🗡️⚡';
        for (let k = 0; k < 18; k++) {
          const x1 = w * (0.04 + Math.random() * 0.92);
          const y1 = h * (0.08 + Math.random() * 0.78);
          const ang = (Math.PI * 2 * k) / 9 + 0.35;
          const len = Math.max(w, h) * 0.9;
          this.slashes.push({
            x1: x1 - Math.cos(ang) * len * 0.5,
            y1: y1 - Math.sin(ang) * len * 0.5,
            x2: x1 + Math.cos(ang) * len * 0.5,
            y2: y1 + Math.sin(ang) * len * 0.5,
            color: k >= 15 ? '#facc15' : (k % 2 ? '#22d3ee' : '#e0f2fe'),
            width: k >= 15 ? 20 : 10,
            progress: 0,
            speed: 0.19,
            alpha: 1,
            delay: Math.floor(k * 1.6),
          });
        }
        this.beams.push({ x1: cx, y1: 0, x2: cx, y2: h, color: '#22d3ee', width: 52, age: 0, maxAge: 34, growFrames: 4, delay: 18 });
        this._spawnCrackWeb(cx, cy, '#22d3ee', 10);
        this.burst(cx, cy, '#06b6d4', 52, ['🗡️', '破招!', '⚡'], { altColor: '#facc15', speed: 6, spread: 14 });
        this.screenShake(true);
        break;

      case 'zhemei': // 天山折梅手：65 片發光霓虹櫻粉梅花龍捲風＋三道月牙擒拿粉紅斬！
        emblemAnim = 'move-anim-spin';
        emblemText = '🌸✨';
        this.vortexes.push({ x: cx, y: cy, radius: 180, arms: 5, arcLen: 0.9, rot: 0, spin: 0.15, age: 0, maxAge: 64, color: '#f472b6', lineWidth: 7 });
        this.slashes.push({ x1: w * 0.05, y1: h * 0.7, x2: w * 0.95, y2: h * 0.25, color: '#f472b6', width: 15, progress: 0, alpha: 1, delay: 2 });
        this.slashes.push({ x1: w * 0.95, y1: h * 0.65, x2: w * 0.05, y2: h * 0.2, color: '#fbcfe8', width: 13, progress: 0, alpha: 1, delay: 7 });
        for (let i = 0; i < 65; i++) {
          this.particles.push({
            x: Math.random() * w,
            y: -20 - Math.random() * 140,
            vx: (Math.random() - 0.5) * 7,
            vy: 3.5 + Math.random() * 6,
            gravity: 0.04,
            size: 18 + Math.random() * 18,
            color: i % 2 === 0 ? '#f472b6' : '#fbcfe8',
            alpha: 1,
            decay: 0.011,
            rot: Math.random() * 6,
            vrot: 0.18,
            text: i % 2 === 0 ? '🌸' : '✿',
            delay: Math.floor(Math.random() * 14),
          });
        }
        this.burst(cx, cy, '#f472b6', 36, null, { altColor: '#fef08a', shape: 'star', trail: true });
        break;

      // === 🛡️ 護體反制系 ===
      case 'jinzhong': // 金鐘罩：巨型黃金梵文護體神鐘從天鎮壓＋六角黃金力場全屏展開！
        emblemAnim = 'move-anim-bell';
        emblemText = '🔔🛡️';
        this.vortexes.push({ x: cx, y: cy, radius: 185, arms: 6, arcLen: 0.7, rot: 0, spin: 0.08, age: 0, maxAge: 62, color: '#fbbf24', lineWidth: 8, polygon: 6 });
        this.vortexes.push({ x: cx, y: cy, radius: 130, arms: 6, arcLen: 0.8, rot: 0.5, spin: -0.1, age: 0, maxAge: 62, color: '#fef08a', lineWidth: 5, polygon: 6 });
        for (let i = 0; i < 6; i++) {
          this.rings.push({ x: cx, y: cy, radius: 24, speed: 10.5, alpha: 1, color: i % 2 ? '#fde047' : '#f59e0b', lineWidth: 9 - i, delay: i * 5, dash: i % 2 ? [14, 10] : null });
        }
        this.burst(cx, cy, '#fbbf24', 48, ['🔔', '🛡️', '無敵!'], { altColor: '#ffffff', gravity: 0.04 });
        this.screenShake(true);
        break;

      case 'lingbo': // 凌波微步：8 道高速閃電 Z 字青翠殘影貫穿螢幕＋旋風氣刃！
        emblemAnim = 'move-anim-dash';
        emblemText = '💨🌀';
        const pts = [[w * 0.1, h * 0.82], [w * 0.88, h * 0.68], [w * 0.12, h * 0.54], [w * 0.88, h * 0.4], [w * 0.14, h * 0.26], [w * 0.86, h * 0.14]];
        for (let i = 0; i < pts.length - 1; i++) {
          this.beams.push({ x1: pts[i][0], y1: pts[i][1], x2: pts[i + 1][0], y2: pts[i + 1][1], color: i % 2 ? '#34d399' : '#22d3ee', width: 16, age: 0, maxAge: 42, growFrames: 3, delay: i * 4 });
          this.rings.push({ x: pts[i + 1][0], y: pts[i + 1][1], radius: 10, speed: 9, alpha: 0.9, color: '#34d399', lineWidth: 5, delay: i * 4 + 2 });
        }
        this.burst(cx, cy, '#34d399', 46, ['💨', '閃避!', '✨'], { altColor: '#22d3ee', gravity: -0.05 });
        break;

      case 'shenxing': // 神行百變：大煙霧彈＋分身高速四散＋翠綠回血光環！
        emblemAnim = 'move-anim-dash';
        emblemText = '🏃💨';
        this.burst(cx, cy, '#cbd5e1', 36, ['💨', '☁️', '溜!'], { gravity: -0.06, speed: 6, spread: 12 });
        this.burst(cx, cy, '#4ade80', 36, ['❤️', '+1命', '🏃'], { altColor: '#fef08a', gravity: -0.1, speed: 4, spread: 8 });
        for (let i = 0; i < 4; i++) {
          this.rings.push({ x: cx, y: cy, radius: 18, speed: 11, alpha: 0.9, color: '#4ade80', lineWidth: 6, delay: i * 6 });
        }
        break;

      case 'yijin': // 易筋經：巨型通天黃金翡翠神光大柱＋旋轉蓮花法陣＋60 顆上升神聖光塵！
        emblemAnim = 'move-anim-pulse';
        emblemText = '✨🪷';
        this.beams.push({ x1: cx, y1: 0, x2: cx, y2: h, color: '#10b981', width: 130, age: 0, maxAge: 58, growFrames: 6, delay: 0 });
        this.beams.push({ x1: cx, y1: 0, x2: cx, y2: h, color: '#fde047', width: 52, age: 0, maxAge: 58, growFrames: 6, delay: 2 });
        this.vortexes.push({ x: cx, y: cy, radius: 170, arms: 8, arcLen: 0.55, rot: 0, spin: 0.1, age: 0, maxAge: 62, color: '#fde047', lineWidth: 6, polygon: 8 });
        for (let i = 0; i < 58; i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * 220,
            y: h * 0.85 + Math.random() * 120,
            vx: (Math.random() - 0.5) * 2.5,
            vy: -5.5 - Math.random() * 7.5,
            gravity: -0.08,
            size: 16 + Math.random() * 14,
            color: i % 2 ? '#34d399' : '#fef08a',
            alpha: 1,
            decay: 0.013,
            rot: 0,
            vrot: 0.1,
            text: i % 3 === 0 ? '✨' : (i % 3 === 1 ? '💚' : '+1'),
            trail: true,
            delay: Math.floor(Math.random() * 16),
          });
        }
        break;

      case 'huagong': // 化功大法：巨大 X 型螢光毒綠鎖鏈封鎖全屏＋劇毒閃電爆破！
        emblemAnim = 'move-anim-slam';
        emblemText = '🧪🔒';
        this.beams.push({ x1: 0, y1: 0, x2: w, y2: h, color: '#a3e635', width: 28, age: 0, maxAge: 46, growFrames: 5, delay: 0 });
        this.beams.push({ x1: w, y1: 0, x2: 0, y2: h, color: '#a855f7', width: 28, age: 0, maxAge: 46, growFrames: 5, delay: 3 });
        this.vortexes.push({ x: cx, y: cy, radius: 195, arms: 6, arcLen: 0.8, rot: 0, spin: -0.15, age: 0, maxAge: 60, color: '#a3e635', lineWidth: 8 });
        for (let i = 0; i < 8; i++) {
          this.bolts.push({ x1: cx, y1: cy, x2: Math.random() * w, y2: Math.random() * h, color: i % 2 ? '#a3e635' : '#a855f7', width: 6, jag: 40, age: 0, maxAge: 34, delay: i * 2 });
        }
        this.burst(cx, cy, '#a3e635', 52, ['🧪', '封印!', '🔒', '☠️'], { altColor: '#a855f7', gravity: 0.04 });
        this.screenShake(true);
        break;

      case 'xixing': // 吸星大法：巨大深紫黑洞引力漩渦狂吸 85 顆流光星塵＋紫雷反噴！
        emblemAnim = 'move-anim-spin-rev';
        emblemText = '🕳️⚡';
        this.vortexes.push({ x: cx, y: cy, radius: 210, arms: 6, arcLen: 1.0, rot: 0, spin: -0.26, age: 0, maxAge: 66, color: '#2dd4bf', lineWidth: 8, shrink: true });
        this.vortexes.push({ x: cx, y: cy, radius: 150, arms: 4, arcLen: 1.2, rot: 1, spin: -0.32, age: 0, maxAge: 66, color: '#c084fc', lineWidth: 6, shrink: true });
        for (let i = 0; i < 85; i++) {
          const ang = (Math.PI * 2 * i) / 85 + Math.random() * 0.2;
          const dist = 180 + Math.random() * 220;
          this.particles.push({
            x: cx + Math.cos(ang) * dist,
            y: cy + Math.sin(ang) * dist,
            vx: -Math.sin(ang) * 7,
            vy: Math.cos(ang) * 7,
            gravity: 0,
            size: 9 + Math.random() * 10,
            color: i % 2 ? '#2dd4bf' : '#c084fc',
            alpha: 1,
            decay: 0.012,
            rot: 0,
            vrot: 0.24,
            shape: 'star',
            trail: true,
            attractTo: { x: cx, y: cy },
            delay: Math.floor(Math.random() * 14),
          });
        }
        this.screenShake(true);
        break;

      // === 🗡️ 暴擊奪令系 ===
      case 'xianglong': // 降龍十八掌：雙條烈焰黃金巨龍衝天＋毀天滅地巨掌拍裂螢幕！
        emblemAnim = 'move-anim-slam';
        emblemText = '🐉🔥🖐️';
        this.dragons.push({ color1: '#facc15', color2: '#f97316', phase: 0, age: 0, maxAge: 52 });
        this.dragons.push({ color1: '#fb7185', color2: '#fde047', phase: Math.PI, age: 0, maxAge: 52 });
        this.beams.push({ x1: cx, y1: h, x2: cx, y2: 0, color: '#f97316', width: 96, age: 0, maxAge: 44, growFrames: 5, delay: 4 });
        this._spawnCrackWeb(cx, cy, '#facc15', 12);
        for (let i = 0; i < 6; i++) {
          this.rings.push({ x: cx, y: cy, radius: 24, speed: 15 - i * 1.3, alpha: 1, color: i % 2 ? '#facc15' : '#fb7185', lineWidth: 10, delay: i * 4 });
        }
        this.burst(cx, cy, '#f97316', 68, ['🔥', '🐉', '💥', '降龍!'], { altColor: '#facc15', speed: 6, spread: 14 });
        this.screenShake(true);
        break;

      case 'liumai': // 六脈神劍：6 道超粗彩虹高能光砲齊射＋連環 6 次超新星爆炸！
        emblemAnim = 'move-anim-slam';
        emblemText = '⚡🗡️⚡';
        const sixColors = ['#f43f5e', '#fb923c', '#facc15', '#34d399', '#22d3ee', '#c084fc'];
        for (let i = 0; i < 6; i++) {
          const sx = w * (0.08 + i * 0.168);
          const tx = cx + (i - 2.5) * 38;
          const ty = h * 0.2;
          this.beams.push({ x1: sx, y1: h, x2: tx, y2: ty, color: sixColors[i], width: 22, age: 0, maxAge: 46, growFrames: 5, delay: i * 3 });
          this.rings.push({ x: tx, y: ty, radius: 10, speed: 12, alpha: 1, color: sixColors[i], lineWidth: 7, delay: i * 3 + 4 });
          this.bolts.push({ x1: sx, y1: h, x2: tx, y2: ty, color: sixColors[i], width: 5, jag: 24, age: 0, maxAge: 36, delay: i * 3 });
        }
        this.burst(cx, h * 0.26, '#f43f5e', 56, ['⚡', '🗡️', '六脈!'], { altColor: '#22d3ee', speed: 6, spread: 13 });
        this.screenShake(true);
        break;

      case 'anran': // 黯然銷魂掌：紫紅雷電劈裂蒼穹＋孤掌重壓＋滿屏燃燒斷腸碎心雨！
        emblemAnim = 'move-anim-slam';
        emblemText = '💔🖐️💜';
        for (let i = 0; i < 8; i++) {
          this.bolts.push({ x1: w * (0.1 + i * 0.11), y1: 0, x2: cx + (Math.random() - 0.5) * 160, y2: h, color: i % 2 ? '#e879f9' : '#f43f5e', width: 7, jag: 42, age: 0, maxAge: 36, delay: i * 2 });
        }
        this._spawnCrackWeb(cx, cy, '#e879f9', 10);
        this.burst(cx, cy, '#e879f9', 58, ['💔', '🖐️', '💜', '銷魂!'], { altColor: '#f43f5e', speed: 6, spread: 13 });
        this.screenShake(true);
        break;

      case 'dagou': // 打狗棒法：翠綠巨棒極速旋風風車＋八道金綠連擊斬＋滿屏金令噴泉！
        emblemAnim = 'move-anim-spin';
        emblemText = '🎋🏅';
        this.vortexes.push({ x: cx, y: cy, radius: 175, arms: 2, arcLen: 1.8, rot: 0, spin: 0.36, age: 0, maxAge: 52, color: '#4ade80', lineWidth: 12 });
        this.vortexes.push({ x: cx, y: cy, radius: 125, arms: 2, arcLen: 1.8, rot: 1.5, spin: -0.32, age: 0, maxAge: 52, color: '#facc15', lineWidth: 8 });
        for (let k = 0; k < 6; k++) {
          this.slashes.push({ x1: w * 0.1, y1: h * (0.2 + k * 0.1), x2: w * 0.9, y2: h * (0.75 - k * 0.08), color: k % 2 ? '#4ade80' : '#fb923c', width: 14, progress: 0, speed: 0.16, alpha: 1, delay: k * 3 });
        }
        this.burst(cx, cy, '#facc15', 52, ['🎋', '🏅', '+2令'], { altColor: '#4ade80', lift: 6, speed: 6, spread: 12 });
        this.screenShake(true);
        break;

      case 'jiuyang': // 九陽神功：12 道熾熱日冕金光旋轉放射＋9 層太陽衝擊波！
        emblemAnim = 'move-anim-pulse';
        emblemText = '☀️🔥';
        for (let i = 0; i < 12; i++) {
          const ang = (Math.PI * 2 * i) / 12;
          this.beams.push({ x1: cx, y1: cy, x2: cx + Math.cos(ang) * Math.max(w, h), y2: cy + Math.sin(ang) * Math.max(w, h), color: i % 2 ? '#fde047' : '#f97316', width: 18, age: 0, maxAge: 48, growFrames: 6, delay: 0 });
        }
        for (let i = 0; i < 7; i++) {
          this.rings.push({ x: cx, y: cy, radius: 18, speed: 10 + i * 1.4, alpha: 1, color: i % 2 ? '#fde047' : '#f97316', lineWidth: 7, delay: i * 4 });
        }
        this.burst(cx, cy, '#facc15', 60, ['☀️', '🔥', '至陽!'], { altColor: '#f97316', gravity: -0.03, speed: 6, spread: 13 });
        this.screenShake(true);
        break;

      case 'jiuyin': // 九陰白骨爪：五道超粗血紅紫電巨爪把整個螢幕撕開五道裂口！
        emblemAnim = 'move-anim-slam';
        emblemText = '💀🩸';
        for (let i = 0; i < 5; i++) {
          const off = (i - 2) * 38;
          this.slashes.push({
            x1: cx - 190 + off,
            y1: cy - 220 - off * 0.25,
            x2: cx + 190 + off,
            y2: cy + 220 - off * 0.25,
            color: i % 2 === 0 ? '#f43f5e' : '#a855f7',
            width: 20,
            progress: 0,
            speed: 0.14,
            alpha: 1,
            delay: i * 2,
          });
          this.bolts.push({ x1: cx - 180 + off, y1: cy - 200, x2: cx + 180 + off, y2: cy + 200, color: '#f43f5e', width: 5, jag: 24, age: 0, maxAge: 32, delay: i * 2 + 2 });
        }
        this.burst(cx, cy, '#f43f5e', 52, ['💀', '🔥', '📜', '撕裂!'], { altColor: '#a855f7', speed: 6, spread: 13 });
        this.screenShake(true);
        break;

      // === 🎭 詭計干擾系 ===
      case 'kuihua': // 葵花寶典：36 道極速緋紅繡花針彈幕狂掃＋紅薔薇花海風暴！
        emblemAnim = 'move-anim-dash';
        emblemText = '🌺⚡';
        for (let i = 0; i < 36; i++) {
          const yPos = h * (0.06 + Math.random() * 0.88);
          const fromLeft = i % 2 === 0;
          this.beams.push({
            x1: fromLeft ? 0 : w,
            y1: yPos,
            x2: fromLeft ? w : 0,
            y2: yPos + (Math.random() - 0.5) * 160,
            color: i % 3 === 0 ? '#facc15' : (i % 2 ? '#ec4899' : '#f43f5e'),
            width: i % 5 === 0 ? 9 : 4.5,
            age: 0,
            maxAge: 26,
            growFrames: 3,
            delay: Math.floor(i * 0.9),
          });
        }
        this.burst(cx, cy, '#ec4899', 58, ['🌺', '🏅', '+2令', '⚡'], { altColor: '#facc15', speed: 7, spread: 14 });
        this.screenShake(true);
        break;

      case 'beiming': // 北冥神功：深海藍紫巨龍捲海嘯漩渦＋偷令奪光！
        emblemAnim = 'move-anim-spin-rev';
        emblemText = '🌊🏅';
        this.dragons.push({ color1: '#38bdf8', color2: '#a855f7', phase: 0.4, age: 0, maxAge: 54 });
        this.vortexes.push({ x: cx, y: cy, radius: 205, arms: 5, arcLen: 1.3, rot: 0, spin: -0.22, age: 0, maxAge: 62, color: '#38bdf8', lineWidth: 9, shrink: true });
        this.vortexes.push({ x: cx, y: cy, radius: 145, arms: 4, arcLen: 1.4, rot: 1, spin: -0.28, age: 0, maxAge: 62, color: '#a855f7', lineWidth: 7, shrink: true });
        this.burst(cx, cy, '#38bdf8', 54, ['🌊', '🏅', '奪令!'], { altColor: '#a855f7', gravity: 0.04 });
        this.screenShake(true);
        break;

      case 'bihai': // 碧海潮生曲：5 條全屏動態震盪魔音波形＋6 層音環＋滿屏霓虹音符！
        emblemAnim = 'move-anim-pulse';
        emblemText = '🪈♫';
        for (let k = 0; k < 5; k++) {
          this.waves.push({
            y: h * (0.2 + k * 0.15),
            amp: 36 + k * 8,
            freq: 0.02 + k * 0.005,
            speed: 0.25 + k * 0.04,
            phase: k * 1.4,
            color: k % 2 ? '#c084fc' : '#22d3ee',
            width: 5.5,
            age: 0,
            maxAge: 62,
          });
        }
        for (let i = 0; i < 6; i++) {
          this.rings.push({ x: cx, y: cy, radius: 20, speed: 9.5, alpha: 0.95, color: i % 2 ? '#c084fc' : '#22d3ee', lineWidth: 5, delay: i * 5, dash: [16, 10] });
        }
        this.burst(cx, cy, '#c084fc', 54, ['♪', '♫', '♬', '🪈', '歸零!'], { altColor: '#22d3ee', gravity: -0.05, speed: 5, spread: 10 });
        break;

      case 'shengsifu': // 生死符：12 枚寒霜冰錐從四面八方極速刺向中心＋冰晶裂網！
        emblemAnim = 'move-anim-spin';
        emblemText = '❄️💠';
        for (let i = 0; i < 12; i++) {
          const ang = (Math.PI * 2 * i) / 12;
          this.beams.push({ x1: cx + Math.cos(ang) * Math.max(w, h) * 0.7, y1: cy + Math.sin(ang) * Math.max(w, h) * 0.7, x2: cx, y2: cy, color: i % 2 ? '#60a5fa' : '#e0f2fe', width: 14, age: 0, maxAge: 42, growFrames: 5, delay: i * 2 });
        }
        this._spawnCrackWeb(cx, cy, '#60a5fa', 12);
        this.burst(cx, cy, '#60a5fa', 58, ['❄️', '💠', '🧊', '-1命'], { altColor: '#ffffff', gravity: 0.05, speed: 6, spread: 13 });
        this.screenShake(true);
        break;

      case 'hamagong': // 蛤蟆功（青蛙武林壓軸終極超必殺！！）：8 道震地金綠衝擊波＋裂地紋＋滿屏「呱——！！ ×2」轟炸！
        emblemAnim = 'move-anim-frog';
        emblemText = '🐸💥👑';
        this._spawnCrackWeb(cx, cy + 20, '#84cc16', 14);
        this.vortexes.push({ x: cx, y: cy, radius: 195, arms: 6, arcLen: 0.9, rot: 0, spin: 0.2, age: 0, maxAge: 62, color: '#84cc16', lineWidth: 9 });
        for (let i = 0; i < 8; i++) {
          this.rings.push({ x: cx, y: cy + 12, radius: 22, speed: 15 - i * 1.1, alpha: 1, color: i % 2 ? '#84cc16' : '#facc15', lineWidth: 11 - i, delay: i * 3 });
        }
        for (let i = 0; i < 8; i++) {
          this.bolts.push({ x1: cx, y1: cy, x2: Math.random() * w, y2: Math.random() * h, color: i % 2 ? '#84cc16' : '#facc15', width: 7, jag: 38, age: 0, maxAge: 34, delay: i * 2 });
        }
        this.burst(cx, cy, '#84cc16', 72, ['🐸', '呱——!!', '×2', '💥', '👑'], { altColor: '#facc15', speed: 7, spread: 15 });
        this.screenShake(true);
        break;

      case 'yiyangzhi': // 一陽指：超高能純金光柱貫穿全屏＋三層旋轉黃金點穴八卦符陣！
        emblemAnim = 'move-anim-slam';
        emblemText = '☝️✨';
        this.beams.push({ x1: cx, y1: h, x2: cx, y2: 0, color: '#fbbf24', width: 58, age: 0, maxAge: 46, growFrames: 4, delay: 0 });
        this.vortexes.push({ x: cx, y: cy, radius: 175, arms: 8, arcLen: 0.5, rot: 0, spin: 0.14, age: 0, maxAge: 58, color: '#fde047', lineWidth: 7, polygon: 8 });
        for (let i = 0; i < 5; i++) {
          this.rings.push({ x: cx, y: cy, radius: 16, speed: 13 - i, alpha: 1, color: i % 2 ? '#fde047' : '#ffffff', lineWidth: 8 - i, delay: i * 4, dash: i % 2 ? [10, 8] : null });
        }
        this.burst(cx, cy, '#fbbf24', 48, ['☝️', '✨', '定身!'], { altColor: '#ffffff', speed: 6, spread: 12 });
        this.screenShake(true);
        break;

      default:
        this.slash(color, isReversal);
        break;
    }

    this._startLoop();
    this._showCallout({
      playerName,
      badge: isReversal ? '⚡ 奧義逆轉！' : `⚡ 絕學發動`,
      title: `${manual.name}`,
      origin: manual.origin,
      quote: manual.quote,
      emblem: emblemText,
      emblemAnim,
      color,
      duration: 1680,
    });
  }

  showManualBanner(playerName, manual, isReversal = false) {
    this.playManualMoveFX(manual?.id, playerName, manual, isReversal);
  }

  _showCallout({ playerName, badge, title, origin, quote, emblem, emblemAnim, color, duration = 1650 }) {
    const existing = document.getElementById('manual-banner-overlay');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'manual-banner-overlay';
    el.className = 'manual-banner-overlay';
    el.style.setProperty('--m-color', color || '#22d3ee');
    el.innerHTML = `
      <div class="mb-cutin-ribbon" aria-hidden="true"></div>
      <div class="manual-banner-card">
        <div class="mb-ring-glow" aria-hidden="true"></div>
        <div class="mb-emblem ${emblemAnim}">${emblem}</div>
        <div class="mb-top">
          <span class="mb-player">${playerName} 施展奧義</span>
          ${badge ? `<span class="mb-rev">${badge}</span>` : ''}
        </div>
        <div class="mb-title">${title}</div>
        <div class="mb-origin">${origin}</div>
        <div class="mb-quote">${quote}</div>
      </div>
    `;
    document.body.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 260);
    }, duration);
  }
}

export const fx = new WulinFXEngine();
