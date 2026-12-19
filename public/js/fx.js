// 《青蛙武林野球拳》Canvas ＋ DOM 專屬招式動畫引擎
// 為全部 24 種金庸武學秘笈量身打造獨立視覺動畫（獨孤九劍連斬、降龍巨掌、六脈雷射、金鐘罩、斗轉星移、蛤蟆功等）

class WulinFXEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.particles = [];
    this.rings = [];
    this.slashes = [];
    this.beams = [];
    this.vortexes = [];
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

      // 1. Vortex / 漩渦與八卦星環
      for (let i = this.vortexes.length - 1; i >= 0; i--) {
        const v = this.vortexes[i];
        v.age += 1;
        v.rot += v.spin;
        const life = 1 - v.age / v.maxAge;
        if (life <= 0) {
          this.vortexes.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(v.x, v.y);
        ctx.rotate(v.rot);
        ctx.globalAlpha = Math.min(1, life * 1.4);
        ctx.strokeStyle = v.color;
        ctx.shadowColor = v.color;
        ctx.shadowBlur = 18;
        ctx.lineWidth = v.lineWidth;
        const r = v.radius * (v.shrink ? (0.3 + life * 0.9) : (0.5 + (1 - life) * 0.9));
        for (let a = 0; a < v.arms; a++) {
          const ang = (Math.PI * 2 * a) / v.arms;
          ctx.beginPath();
          ctx.arc(0, 0, r, ang, ang + v.arcLen);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Rings / 震盪衝擊波與音波環
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        if (r.delay > 0) { r.delay--; continue; }
        r.radius += r.speed;
        r.alpha *= r.fade || 0.91;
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
        if (r.dash) ctx.setLineDash(r.dash);
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.restore();
      }

      // 3. Beams / 雷射劍氣、光柱、繡花針與一陽指光束
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        if (b.delay > 0) { b.delay--; continue; }
        b.age += 1;
        const life = 1 - b.age / b.maxAge;
        if (life <= 0) {
          this.beams.splice(i, 1);
          continue;
        }
        const grow = Math.min(1, b.age / Math.max(3, b.growFrames || 5));
        const x2 = b.x1 + (b.x2 - b.x1) * grow;
        const y2 = b.y1 + (b.y2 - b.y1) * grow;
        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 1.6);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * life;
        ctx.lineCap = 'round';
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.2, b.width * 0.36 * life);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Slashes / 刀光劍氣與爪痕
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        const s = this.slashes[i];
        if (s.delay > 0) { s.delay--; continue; }
        s.progress += s.speed || 0.11;
        s.alpha = Math.max(0, 1 - Math.max(0, s.progress - 0.35) * 1.45);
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
        ctx.lineWidth = Math.max(1.4, s.width * 0.34 * s.alpha);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Particles / 粒子、花瓣、星火、吸星真氣、音符、冰晶
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        if (p.delay > 0) { p.delay--; continue; }
        if (p.attractTo) {
          const dx = p.attractTo.x - p.x;
          const dy = p.attractTo.y - p.y;
          p.vx = p.vx * 0.88 + dx * 0.065;
          p.vy = p.vy * 0.88 + dy * 0.065;
          if (Math.hypot(dx, dy) < 16) p.alpha -= 0.14;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= p.drag || 0.985;
        p.alpha -= p.decay;
        p.rot += p.vrot;
        if (p.alpha <= 0.02) {
          this.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.text) {
          ctx.font = `900 ${p.size}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          ctx.fillText(p.text, 0, 0);
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        }
        ctx.restore();
      }

      if (
        this.particles.length === 0 &&
        this.rings.length === 0 &&
        this.slashes.length === 0 &&
        this.beams.length === 0 &&
        this.vortexes.length === 0
      ) {
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  burst(x, y, color = '#22d3ee', count = 28, texts = null, opts = {}) {
    this.init();
    this.rings.push({ x, y, radius: 12, speed: 9.5, alpha: 0.95, color, lineWidth: 5, delay: 0 });
    this.rings.push({ x, y, radius: 4, speed: 6, alpha: 0.7, color: '#ffffff', lineWidth: 2.5, delay: 2 });
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = (opts.speed || 3.5) + Math.random() * (opts.spread || 8.5);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (opts.lift ?? 2),
        gravity: opts.gravity ?? 0.22,
        drag: opts.drag ?? 0.985,
        size: texts ? 16 + Math.random() * 14 : 6 + Math.random() * 6,
        color: i % 3 === 0 ? '#ffffff' : color,
        alpha: 1,
        decay: opts.decay ?? (0.017 + Math.random() * 0.013),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        text: texts ? texts[i % texts.length] : null,
        shape: opts.shape || 'rect',
        delay: 0,
      });
    }
    this._startLoop();
  }

  slash(color = '#22d3ee', doubleCross = true) {
    this.init();
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.slashes.push({ x1: w * 0.12, y1: h * 0.62, x2: w * 0.88, y2: h * 0.28, color, width: 11, progress: 0, alpha: 1, delay: 0 });
    if (doubleCross) {
      this.slashes.push({ x1: w * 0.85, y1: h * 0.66, x2: w * 0.15, y2: h * 0.3, color: '#facc15', width: 8, progress: 0, alpha: 1, delay: 5 });
    }
    this.burst(w * 0.5, h * 0.45, color, 24);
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
        delay: 0,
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

  // 🎭 空城計虛招大成慶祝特效
  playFeintWinFX(playerName) {
    this.init();
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.44;
    this.burst(cx, cy, '#facc15', 28, ['🎭', '✨', '🏅']);
    this._showCallout({
      playerName,
      badge: '🎭 虛招・空城計大成！',
      title: '空城計騙過全場！',
      origin: '省下秘笈照樣贏：+1 令・補抽秘笈',
      quote: '「兵不厭詐，這手空牌就把你們唬住了！」',
      emblem: '🎭',
      emblemAnim: 'move-anim-dash',
      color: '#facc15',
      duration: 1300,
    });
  }

  // === 全 24 種金庸武學專屬招式動畫分派器 ===
  playManualMoveFX(manualId, playerName, manual, isReversal = false) {
    this.init();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w * 0.5;
    const cy = h * 0.46;
    const color = manual?.color || '#22d3ee';
    let emblemAnim = 'move-anim-pulse';
    let emblemText = manual?.emoji || '⚡';

    switch (manualId) {
      // === ⚡ 逆轉變招系 ===
      case 'douzhuan': // 斗轉星移：逆時針星環渦流＋滿天繁星翻轉
        emblemAnim = 'move-anim-spin-rev';
        this.vortexes.push({ x: cx, y: cy, radius: 135, arms: 4, arcLen: 1.0, rot: 0, spin: -0.16, age: 0, maxAge: 52, color: '#38bdf8', lineWidth: 5, shrink: false });
        this.vortexes.push({ x: cx, y: cy, radius: 90, arms: 3, arcLen: 1.2, rot: 1, spin: 0.2, age: 0, maxAge: 52, color: '#c084fc', lineWidth: 3.5, shrink: true });
        this.burst(cx, cy, '#38bdf8', 36, ['✦', '★', '🌌'], { gravity: 0.02, speed: 4, spread: 9 });
        this.screenShake(true);
        break;

      case 'qiankun': // 乾坤大挪移：陰陽太極 180° 顛倒翻轉＋黑白電弧對衝
        emblemAnim = 'move-anim-flip';
        this.vortexes.push({ x: cx, y: cy, radius: 120, arms: 2, arcLen: 2.2, rot: 0, spin: 0.18, age: 0, maxAge: 48, color: '#f8fafc', lineWidth: 7 });
        this.vortexes.push({ x: cx, y: cy, radius: 120, arms: 2, arcLen: 2.2, rot: Math.PI, spin: 0.18, age: 0, maxAge: 48, color: '#818cf8', lineWidth: 7 });
        this.burst(cx, cy, '#818cf8', 24, ['☀️', '🌑', '☯️'], { gravity: 0.03 });
        this.screenShake(false);
        break;

      case 'zuoyou': // 左右互搏：左右雙拳幻影交叉對撞
        emblemAnim = 'move-anim-double';
        this.beams.push({ x1: 0, y1: cy, x2: cx, y2: cy, color: '#22d3ee', width: 16, age: 0, maxAge: 28, growFrames: 6, delay: 0 });
        this.beams.push({ x1: w, y1: cy, x2: cx, y2: cy, color: '#facc15', width: 16, age: 0, maxAge: 28, growFrames: 6, delay: 0 });
        this.burst(cx, cy, '#22d3ee', 26, ['✊', '✌️', '🖐️'], { gravity: 0.12 });
        break;

      case 'taiji': // 太極拳：柔化氣旋護盾＋金光反彈射線
        emblemAnim = 'move-anim-spin';
        this.vortexes.push({ x: cx, y: cy, radius: 105, arms: 2, arcLen: 2.6, rot: 0, spin: 0.12, age: 0, maxAge: 50, color: '#67e8f9', lineWidth: 6 });
        this.rings.push({ x: cx, y: cy, radius: 22, speed: 6.5, alpha: 0.9, color: '#facc15', lineWidth: 5, delay: 12 });
        this.beams.push({ x1: cx, y1: cy, x2: cx, y2: h * 0.12, color: '#facc15', width: 14, age: 0, maxAge: 32, growFrames: 5, delay: 14 });
        this.burst(cx, cy, '#67e8f9', 22, ['🌀', '☯️'], { gravity: 0.02 });
        break;

      case 'dugu': // 獨孤九劍：九道極速青白劍氣交織連斬！
        emblemAnim = 'move-anim-slam';
        for (let k = 0; k < 9; k++) {
          const x1 = w * (0.08 + Math.random() * 0.84);
          const y1 = h * (0.14 + Math.random() * 0.65);
          const ang = (Math.PI * 2 * k) / 9 + 0.3;
          const len = Math.min(w, h) * 0.72;
          this.slashes.push({
            x1: x1 - Math.cos(ang) * len * 0.45,
            y1: y1 - Math.sin(ang) * len * 0.45,
            x2: x1 + Math.cos(ang) * len * 0.55,
            y2: y1 + Math.sin(ang) * len * 0.55,
            color: k === 8 ? '#facc15' : '#06b6d4',
            width: k === 8 ? 15 : 8,
            progress: 0,
            speed: 0.17,
            alpha: 1,
            delay: k * 3,
          });
        }
        this.burst(cx, cy, '#06b6d4', 30, ['🗡️', '⚡']);
        this.screenShake(true);
        break;

      case 'zhemei': // 天山折梅手：霓虹櫻粉梅花花瓣漩渦飛舞
        emblemAnim = 'move-anim-spin';
        this.vortexes.push({ x: cx, y: cy, radius: 115, arms: 5, arcLen: 0.75, rot: 0, spin: 0.1, age: 0, maxAge: 52, color: '#f472b6', lineWidth: 4 });
        for (let i = 0; i < 34; i++) {
          this.particles.push({
            x: Math.random() * w,
            y: -10 - Math.random() * 80,
            vx: (Math.random() - 0.5) * 4.5,
            vy: 2.5 + Math.random() * 4,
            gravity: 0.04,
            size: 16 + Math.random() * 12,
            color: i % 2 === 0 ? '#f472b6' : '#fbcfe8',
            alpha: 1,
            decay: 0.013,
            rot: Math.random() * 6,
            vrot: 0.14,
            text: i % 3 === 0 ? '🌸' : '✿',
            delay: Math.floor(Math.random() * 12),
          });
        }
        break;

      // === 🛡️ 護體反制系 ===
      case 'jinzhong': // 金鐘罩：黃金梵文能量鐘從天而降＋三層音波盾
        emblemAnim = 'move-anim-bell';
        for (let i = 0; i < 4; i++) {
          this.rings.push({ x: cx, y: cy, radius: 24, speed: 7.5, alpha: 0.95, color: '#fbbf24', lineWidth: 6 - i, delay: i * 6, dash: i % 2 ? [10, 8] : null });
        }
        this.burst(cx, cy, '#fbbf24', 24, ['🔔', '🛡️', '✨'], { gravity: 0.05 });
        break;

      case 'lingbo': // 凌波微步：高速 Z 字青翠殘影閃現＋輕風氣流
        emblemAnim = 'move-anim-dash';
        const pts = [[w * 0.18, h * 0.65], [w * 0.8, h * 0.52], [w * 0.22, h * 0.38], [w * 0.78, h * 0.26]];
        for (let i = 0; i < pts.length - 1; i++) {
          this.beams.push({ x1: pts[i][0], y1: pts[i][1], x2: pts[i + 1][0], y2: pts[i + 1][1], color: '#34d399', width: 9, age: 0, maxAge: 34, growFrames: 4, delay: i * 5 });
        }
        this.burst(cx, cy, '#34d399', 26, ['💨', '✨'], { gravity: -0.04 });
        break;

      case 'shenxing': // 神行百變：煙霧彈分身往四方閃溜＋回血綠光
        emblemAnim = 'move-anim-dash';
        this.burst(cx, cy, '#94a3b8', 22, ['💨', '☁️'], { gravity: -0.05, speed: 5, spread: 8 });
        this.burst(cx, cy, '#4ade80', 18, ['❤️', '+1', '🏃'], { gravity: -0.08, speed: 3, spread: 5 });
        break;

      case 'yijin': // 易筋經：璀璨佛光光柱從天而降＋上升治癒粒子
        emblemAnim = 'move-anim-pulse';
        this.beams.push({ x1: cx, y1: 0, x2: cx, y2: h, color: '#10b981', width: 64, age: 0, maxAge: 46, growFrames: 8, delay: 0 });
        this.beams.push({ x1: cx, y1: 0, x2: cx, y2: h, color: '#fde047', width: 24, age: 0, maxAge: 46, growFrames: 8, delay: 2 });
        for (let i = 0; i < 28; i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * 140,
            y: h * 0.75 + Math.random() * 80,
            vx: (Math.random() - 0.5) * 1.4,
            vy: -4 - Math.random() * 5,
            gravity: -0.05,
            size: 16 + Math.random() * 10,
            color: i % 2 ? '#34d399' : '#fef08a',
            alpha: 1,
            decay: 0.016,
            rot: 0,
            vrot: 0.08,
            text: i % 3 === 0 ? '✨' : '💚',
            delay: Math.floor(Math.random() * 14),
          });
        }
        break;

      case 'huagong': // 化功大法：劇毒綠紫腐蝕霧浪＋鎖鏈封印
        emblemAnim = 'move-anim-slam';
        this.vortexes.push({ x: cx, y: cy, radius: 140, arms: 6, arcLen: 0.65, rot: 0, spin: -0.11, age: 0, maxAge: 52, color: '#a3e635', lineWidth: 5 });
        this.burst(cx, cy, '#a3e635', 32, ['🧪', '🔒', '☠️'], { gravity: 0.05 });
        this.screenShake(true);
        break;

      case 'xixing': // 吸星大法：深紫黑洞引力漩渦，四面八方真氣強吸回中心！
        emblemAnim = 'move-anim-spin-rev';
        this.vortexes.push({ x: cx, y: cy, radius: 135, arms: 5, arcLen: 0.9, rot: 0, spin: -0.22, age: 0, maxAge: 56, color: '#2dd4bf', lineWidth: 4.5, shrink: true });
        for (let i = 0; i < 42; i++) {
          const ang = (Math.PI * 2 * i) / 42;
          const dist = 160 + Math.random() * 140;
          this.particles.push({
            x: cx + Math.cos(ang) * dist,
            y: cy + Math.sin(ang) * dist,
            vx: -Math.sin(ang) * 4,
            vy: Math.cos(ang) * 4,
            gravity: 0,
            size: 8 + Math.random() * 8,
            color: i % 2 ? '#2dd4bf' : '#c084fc',
            alpha: 1,
            decay: 0.015,
            rot: 0,
            vrot: 0.2,
            shape: 'circle',
            attractTo: { x: cx, y: cy },
            delay: Math.floor(Math.random() * 10),
          });
        }
        break;

      // === 🗡️ 暴擊奪令系 ===
      case 'xianglong': // 降龍十八掌：烈焰巨龍衝撞＋重擊震盪波！
        emblemAnim = 'move-anim-slam';
        emblemText = '🐉🖐️';
        this.beams.push({ x1: cx, y1: h * 0.9, x2: cx, y2: h * 0.15, color: '#fb7185', width: 42, age: 0, maxAge: 34, growFrames: 5, delay: 0 });
        for (let i = 0; i < 4; i++) {
          this.rings.push({ x: cx, y: cy, radius: 20, speed: 12 - i * 1.4, alpha: 0.95, color: i % 2 ? '#facc15' : '#fb7185', lineWidth: 7, delay: i * 4 });
        }
        this.burst(cx, cy, '#f97316', 38, ['🔥', '🐉', '💥'], { speed: 5, spread: 10 });
        this.screenShake(true);
        break;

      case 'liumai': // 六脈神劍：六道彩虹高能雷射劍氣從底部齊發狙擊！
        emblemAnim = 'move-anim-slam';
        const sixColors = ['#f43f5e', '#fb923c', '#facc15', '#34d399', '#22d3ee', '#c084fc'];
        for (let i = 0; i < 6; i++) {
          const sx = w * (0.12 + i * 0.152);
          this.beams.push({ x1: sx, y1: h * 0.92, x2: cx + (i - 2.5) * 24, y2: h * 0.16, color: sixColors[i], width: 11, age: 0, maxAge: 36, growFrames: 5, delay: i * 3 });
        }
        this.burst(cx, h * 0.28, '#f43f5e', 30, ['⚡', '🗡️']);
        this.screenShake(true);
        break;

      case 'anran': // 黯然銷魂掌：悲愴紫紅心雨＋孤掌驚天衝擊！
        emblemAnim = 'move-anim-slam';
        this.rings.push({ x: cx, y: cy, radius: 18, speed: 11, alpha: 0.95, color: '#e879f9', lineWidth: 7, delay: 0 });
        this.burst(cx, cy, '#e879f9', 34, ['💔', '🖐️', '💜'], { gravity: 0.14 });
        this.screenShake(true);
        break;

      case 'dagou': // 打狗棒法：翠綠竹棒高速旋轉舞弧＋挑飛金令！
        emblemAnim = 'move-anim-spin';
        this.vortexes.push({ x: cx, y: cy, radius: 110, arms: 2, arcLen: 1.5, rot: 0, spin: 0.28, age: 0, maxAge: 42, color: '#4ade80', lineWidth: 7 });
        this.slashes.push({ x1: w * 0.2, y1: h * 0.65, x2: w * 0.8, y2: h * 0.25, color: '#fb923c', width: 12, progress: 0, alpha: 1, delay: 4 });
        this.burst(cx, cy, '#facc15', 26, ['🎋', '🏅'], { lift: 5 });
        break;

      case 'jiuyang': // 九陽神功：九重烈日金環爆光＋太陽風暴
        emblemAnim = 'move-anim-pulse';
        for (let i = 0; i < 5; i++) {
          this.rings.push({ x: cx, y: cy, radius: 16, speed: 8.5 + i, alpha: 0.95, color: i % 2 ? '#fde047' : '#f97316', lineWidth: 5, delay: i * 4 });
        }
        this.burst(cx, cy, '#facc15', 34, ['☀️', '🔥', '✨'], { gravity: -0.02, speed: 5, spread: 9 });
        break;

      case 'jiuyin': // 九陰白骨爪：五道血紅利爪抓痕狠狠撕裂螢幕！
        emblemAnim = 'move-anim-slam';
        for (let i = 0; i < 5; i++) {
          const off = (i - 2) * 26;
          this.slashes.push({
            x1: cx - 130 + off,
            y1: cy - 130 - off * 0.25,
            x2: cx + 130 + off,
            y2: cy + 130 - off * 0.25,
            color: i % 2 === 0 ? '#f43f5e' : '#a855f7',
            width: 10,
            progress: 0,
            speed: 0.14,
            alpha: 1,
            delay: i * 2,
          });
        }
        this.burst(cx, cy, '#f43f5e', 26, ['💀', '🔥', '📜']);
        this.screenShake(true);
        break;

      // === 🎭 詭計干擾系 ===
      case 'kuihua': // 葵花寶典：滿螢幕極速緋紅繡花針雨＋紅花漫天
        emblemAnim = 'move-anim-dash';
        for (let i = 0; i < 16; i++) {
          const yPos = h * (0.15 + Math.random() * 0.7);
          const fromLeft = i % 2 === 0;
          this.beams.push({
            x1: fromLeft ? 0 : w,
            y1: yPos,
            x2: fromLeft ? w : 0,
            y2: yPos + (Math.random() - 0.5) * 90,
            color: i % 3 === 0 ? '#facc15' : '#ec4899',
            width: 4,
            age: 0,
            maxAge: 22,
            growFrames: 3,
            delay: Math.floor(i * 1.4),
          });
        }
        this.burst(cx, cy, '#ec4899', 30, ['🌺', '🏅', '💔']);
        this.screenShake(true);
        break;

      case 'beiming': // 北冥神功：深海藍紫巨浪漩渦＋捲走武林令
        emblemAnim = 'move-anim-spin-rev';
        this.vortexes.push({ x: cx, y: cy, radius: 130, arms: 4, arcLen: 1.2, rot: 0, spin: -0.18, age: 0, maxAge: 52, color: '#38bdf8', lineWidth: 6, shrink: true });
        this.burst(cx, cy, '#a855f7', 28, ['🌊', '🏅', '💧'], { gravity: 0.08 });
        break;

      case 'bihai': // 碧海潮生曲：層層擴散音波環＋漫天霓虹音符！
        emblemAnim = 'move-anim-pulse';
        for (let i = 0; i < 5; i++) {
          this.rings.push({ x: cx, y: cy, radius: 18, speed: 6.5, alpha: 0.9, color: i % 2 ? '#c084fc' : '#22d3ee', lineWidth: 4, delay: i * 7, dash: [14, 10] });
        }
        this.burst(cx, cy, '#c084fc', 28, ['♪', '♫', '♬', '🪈'], { gravity: -0.05, speed: 3, spread: 6 });
        break;

      case 'shengsifu': // 生死符：高速寒霜冰晶飛射＋冰裂爆開
        emblemAnim = 'move-anim-spin';
        this.rings.push({ x: cx, y: cy, radius: 18, speed: 9, alpha: 0.95, color: '#60a5fa', lineWidth: 5, delay: 0, dash: [6, 6] });
        this.burst(cx, cy, '#60a5fa', 34, ['❄️', '💠', '🧊'], { gravity: 0.06, speed: 4, spread: 9 });
        this.screenShake(false);
        break;

      case 'hamagong': // 蛤蟆功（青蛙本命神功！）：蓄力金綠巨蛙氣浪三連轟天！！
        emblemAnim = 'move-anim-frog';
        emblemText = '🐸💥';
        for (let i = 0; i < 5; i++) {
          this.rings.push({ x: cx, y: cy + 16, radius: 22, speed: 11.5 - i, alpha: 0.98, color: i % 2 ? '#84cc16' : '#facc15', lineWidth: 8 - i, delay: i * 4 });
        }
        this.burst(cx, cy, '#84cc16', 40, ['🐸', '呱!', '×2', '💥'], { speed: 5, spread: 11 });
        this.screenShake(true);
        break;

      case 'yiyangzhi': // 一陽指：純金凝練指勁光束精準點穴定身！
        emblemAnim = 'move-anim-slam';
        this.beams.push({ x1: cx, y1: h * 0.9, x2: cx, y2: cy, color: '#fbbf24', width: 22, age: 0, maxAge: 36, growFrames: 4, delay: 0 });
        this.rings.push({ x: cx, y: cy, radius: 14, speed: 9.5, alpha: 1, color: '#fde047', lineWidth: 6, delay: 4 });
        this.rings.push({ x: cx, y: cy, radius: 14, speed: 5.5, alpha: 0.85, color: '#ffffff', lineWidth: 3, delay: 8, dash: [8, 8] });
        this.burst(cx, cy, '#fbbf24', 24, ['☝️', '✨', '🎯']);
        break;

      default:
        this.slash(color, isReversal);
        break;
    }

    this._startLoop();
    this._showCallout({
      playerName,
      badge: isReversal ? '⚡ 局勢大逆轉！' : `${manual.origin}`,
      title: `${manual.name}`,
      origin: manual.origin,
      quote: manual.quote,
      emblem: emblemText,
      emblemAnim,
      color,
      duration: 1450,
    });
  }

  // 向下相容舊呼叫
  showManualBanner(playerName, manual, isReversal = false) {
    this.playManualMoveFX(manual?.id, playerName, manual, isReversal);
  }

  _showCallout({ playerName, badge, title, origin, quote, emblem, emblemAnim, color, duration = 1420 }) {
    const existing = document.getElementById('manual-banner-overlay');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'manual-banner-overlay';
    el.className = 'manual-banner-overlay';
    el.style.setProperty('--m-color', color || '#22d3ee');
    el.innerHTML = `
      <div class="manual-banner-card">
        <div class="mb-emblem ${emblemAnim}">${emblem}</div>
        <div class="mb-top">
          <span class="mb-player">${playerName} 施展絕學</span>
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
      setTimeout(() => el.remove(), 240);
    }, duration);
  }
}

export const fx = new WulinFXEngine();
