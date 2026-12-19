// 《青蛙武林野球拳》v2.0 電影級水墨真氣武學動畫引擎
// 致敬《下一站江湖2》降龍十八掌演繹：
// 飛白濃墨書法題字 + globalCompositeOperation='lighter' 加色白熱真氣 + 真實發光神龍/巨掌/劍弧/金鐘/八卦/巨蛙圖騰 + 水墨黑煙＋3D地面氣浪＋餘燼飄散

// 專屬招式巨型發光真氣 SVG 圖騰（無卡通 emoji，純武俠光雕線條）
const WUXIA_TOTEMS = {
  // 降龍十八掌 / 黯然銷魂掌：巨大發光真氣掌印
  palm: (c1, c2) => `
    <svg viewBox="0 0 240 240" class="wuxia-totem-svg totem-slam" style="--tc1:${c1};--tc2:${c2}">
      <defs>
        <radialGradient id="pg" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
          <stop offset="45%" stop-color="${c1}" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="120" cy="128" r="96" fill="url(#pg)" opacity="0.55"/>
      <g fill="none" stroke="#fffbe6" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" filter="drop-shadow(0 0 14px ${c1})">
        <path d="M84 196 C66 178 60 150 64 126 L56 84 C55 72 70 70 74 82 L84 114 L84 54 C84 40 100 40 101 54 L104 108 L112 42 C113 28 130 28 130 43 L128 108 L142 52 C145 38 161 42 158 56 L146 116 L168 82 C175 71 189 80 181 92 L156 144 C150 168 140 186 124 198 Z" fill="${c1}" fill-opacity="0.34" stroke="${c1}" stroke-width="5.5"/>
        <circle cx="116" cy="144" r="22" stroke="${c2}" stroke-width="2.5" stroke-dasharray="6 4"/>
        <circle cx="116" cy="144" r="10" fill="#ffffff" fill-opacity="0.85"/>
      </g>
    </svg>`,

  // 金鐘罩：立體黃金梵文護體神鐘
  bell: (c1, c2) => `
    <svg viewBox="0 0 240 240" class="wuxia-totem-svg totem-bell" style="--tc1:${c1};--tc2:${c2}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
          <stop offset="40%" stop-color="${c1}" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="${c2}" stop-opacity="0.12"/>
        </linearGradient>
      </defs>
      <g filter="drop-shadow(0 0 18px ${c1})">
        <path d="M108 32 C108 18 132 18 132 32" fill="none" stroke="#fffbe6" stroke-width="5"/>
        <path d="M120 34 C76 38 58 84 52 146 L36 188 Q120 212 204 188 L188 146 C182 84 164 38 120 34 Z" fill="url(#bg)" stroke="#fffbe6" stroke-width="4"/>
        <ellipse cx="120" cy="188" rx="84" ry="18" fill="none" stroke="${c1}" stroke-width="4"/>
        <path d="M58 128 Q120 144 182 128 M66 86 Q120 98 174 86" fill="none" stroke="#fffbe6" stroke-width="2.4" stroke-dasharray="8 5"/>
        <polygon points="120,66 138,100 120,134 102,100" fill="none" stroke="#fffbe6" stroke-width="2.5"/>
      </g>
    </svg>`,

  // 乾坤大挪移 / 太極拳 / 斗轉星移：立體八卦太極真氣陣
  bagua: (c1, c2) => `
    <svg viewBox="0 0 260 260" class="wuxia-totem-svg totem-spin" style="--tc1:${c1};--tc2:${c2}">
      <g filter="drop-shadow(0 0 16px ${c1})" stroke="#fffbe6" fill="none">
        <polygon points="130,14 212,48 246,130 212,212 130,246 48,212 14,130 48,48" stroke="${c1}" stroke-width="3.5" fill="${c1}" fill-opacity="0.08"/>
        <circle cx="130" cy="130" r="88" stroke="${c2}" stroke-width="3" stroke-dasharray="14 6"/>
        <circle cx="130" cy="130" r="64" stroke="#ffffff" stroke-width="3.5"/>
        <path d="M130 66 A64 64 0 0 1 130 194 A32 32 0 0 1 130 130 A32 32 0 0 0 130 66 Z" fill="#ffffff" fill-opacity="0.65"/>
        <circle cx="130" cy="98" r="10" fill="${c2}" stroke="none"/>
        <circle cx="130" cy="162" r="10" fill="#ffffff" stroke="none"/>
      </g>
    </svg>`,

  // 獨孤九劍 / 一陽指：貫天太虛神劍虛影
  sword: (c1, c2) => `
    <svg viewBox="0 0 240 280" class="wuxia-totem-svg totem-cleave" style="--tc1:${c1};--tc2:${c2}">
      <g filter="drop-shadow(0 0 20px ${c1})">
        <polygon points="120,8 134,194 120,210 106,194" fill="#ffffff" fill-opacity="0.88" stroke="${c1}" stroke-width="3.5"/>
        <line x1="120" y1="22" x2="120" y2="196" stroke="${c2}" stroke-width="3"/>
        <path d="M74 196 Q120 182 166 196 Q120 212 74 196 Z" fill="${c1}" stroke="#fffbe6" stroke-width="3"/>
        <rect x="113" y="204" width="14" height="46" rx="4" fill="#0f172a" stroke="#facc15" stroke-width="2.5"/>
        <circle cx="120" cy="256" r="9" fill="#fef08a" stroke="${c1}" stroke-width="2.5"/>
      </g>
    </svg>`,

  // 蛤蟆功（青蛙武林壓軸神功）：巨型金綠發光武聖蛙皇法相！
  frog: (c1, c2) => `
    <svg viewBox="0 0 260 220" class="wuxia-totem-svg totem-frog" style="--tc1:${c1};--tc2:${c2}">
      <defs>
        <radialGradient id="fg" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
          <stop offset="45%" stop-color="${c1}" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="130" cy="126" rx="112" ry="78" fill="url(#fg)" opacity="0.65"/>
      <g filter="drop-shadow(0 0 20px ${c1})" fill="none" stroke="#fffbe6" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">
        <!-- 賽博武俠斗笠光影 -->
        <path d="M46 66 L130 22 L214 66 Q130 82 46 66 Z" fill="${c2}" fill-opacity="0.32" stroke="#fef08a"/>
        <!-- 蓄力蹲伏巨蛙輪廓 -->
        <path d="M56 146 C44 106 72 78 130 78 C188 78 216 106 204 146 C192 178 164 190 130 190 C96 190 68 178 56 146 Z" fill="${c1}" fill-opacity="0.22"/>
        <!-- 雙目真氣金瞳 -->
        <circle cx="96" cy="108" r="14" fill="#fef08a" fill-opacity="0.88" stroke="${c1}"/>
        <circle cx="164" cy="108" r="14" fill="#fef08a" fill-opacity="0.88" stroke="${c1}"/>
        <!-- 蓄力膨脹蛙腮與震天巨口 -->
        <path d="M78 144 Q130 174 182 144" stroke="#fef08a" stroke-width="5"/>
        <ellipse cx="130" cy="186" rx="96" ry="18" stroke="${c1}" stroke-width="3" stroke-dasharray="10 6"/>
      </g>
    </svg>`,

  // 易筋經 / 九陽神功：金色神聖蓮花太陽法陣
  lotus: (c1, c2) => `
    <svg viewBox="0 0 260 260" class="wuxia-totem-svg totem-spin" style="--tc1:${c1};--tc2:${c2}">
      <g filter="drop-shadow(0 0 18px ${c1})" stroke="#fffbe6" stroke-width="3" fill="${c1}" fill-opacity="0.18">
        ${Array.from({ length: 8 }, (_, i) => `<ellipse cx="130" cy="70" rx="22" ry="56" transform="rotate(${i * 45} 130 130)"/>`).join('')}
        <circle cx="130" cy="130" r="34" fill="#ffffff" fill-opacity="0.72" stroke="${c2}" stroke-width="4"/>
      </g>
    </svg>`,
};

class WulinFXEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.inkClouds = [];   // 底層水墨黑煙（一般混色，用來襯托亮光）
    this.groundRings = []; // 3D 透視地面氣浪橢圓
    this.starbursts = [];  // 白熱放射尖銳衝擊光束 (Radial Starburst)
    this.dragons = [];     // 精細發光線條真氣神龍（含龍首、龍鬚、漸細龍尾與加色光暈）
    this.arcs = [];        // 弧形掌風／月牙劍氣刀光帶 (Ribbon Trails)
    this.beams = [];       // 高能光柱與雷射劍氣
    this.bolts = [];       // 鋸齒真氣閃電
    this.particles = [];   // 餘燼金點、梅花五瓣、冰晶六角與聚氣流絲
    this.flashes = [];     // 畫面反白／元素光暈
    this.waves = [];       // 動態音律波浪
    this.rafId = null;
  }

  init() {
    if (this.canvas) return;
    const c = document.createElement('canvas');
    c.id = 'wulin-fx-canvas';
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:97;';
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

      // ===== LAYER A: 正常混色 — 濃墨氣霧（襯托前景高亮度發光真氣）=====
      ctx.globalCompositeOperation = 'source-over';
      for (let i = this.inkClouds.length - 1; i >= 0; i--) {
        const ic = this.inkClouds[i];
        if (ic.delay > 0) { ic.delay--; continue; }
        ic.age++;
        ic.x += ic.vx;
        ic.y += ic.vy;
        ic.r += ic.grow;
        const p = ic.age / ic.maxAge;
        if (p >= 1) { this.inkClouds.splice(i, 1); continue; }
        const alpha = Math.sin(p * Math.PI) * ic.maxAlpha;
        ctx.save();
        const g = ctx.createRadialGradient(ic.x, ic.y, ic.r * 0.1, ic.x, ic.y, ic.r);
        g.addColorStop(0, `rgba(${ic.rgb}, ${alpha})`);
        g.addColorStop(0.55, `rgba(${ic.rgb}, ${alpha * 0.55})`);
        g.addColorStop(1, `rgba(${ic.rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ic.x, ic.y, ic.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // ===== LAYER B: 加色發光層 ('lighter') — 3A 級白熱核心＋金色／彩光外暈 =====
      ctx.globalCompositeOperation = 'lighter';

      // B1. 全螢幕柔和氛圍閃光
      for (let i = this.flashes.length - 1; i >= 0; i--) {
        const f = this.flashes[i];
        if (f.delay > 0) { f.delay--; continue; }
        f.age++;
        const life = 1 - f.age / f.maxAge;
        if (life <= 0) { this.flashes.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = f.alpha * life * life;
        const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 8, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        g.addColorStop(0, '#fffbe6');
        g.addColorStop(0.32, f.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // B2. 3D 透視地面氣浪橢圓（蓄力內縮 or 爆裂擴散）
      for (let i = this.groundRings.length - 1; i >= 0; i--) {
        const gr = this.groundRings[i];
        if (gr.delay > 0) { gr.delay--; continue; }
        gr.age++;
        const p = gr.age / gr.maxAge;
        if (p >= 1) { this.groundRings.splice(i, 1); continue; }
        const ease = 1 - Math.pow(1 - p, 3);
        const rx = gr.rStart + (gr.rEnd - gr.rStart) * ease;
        const ry = rx * (gr.tilt || 0.34);
        const alpha = (1 - p) * (gr.alpha || 0.95);
        ctx.save();
        ctx.translate(gr.x, gr.y);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = gr.color;
        ctx.lineWidth = gr.lineWidth * (1 - p * 0.5);
        if (gr.dash) ctx.setLineDash(gr.dash);
        ctx.shadowColor = gr.color;
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
        ctx.stroke();
        // 內層白熱線
        ctx.strokeStyle = '#fffbe6';
        ctx.lineWidth = Math.max(1.2, gr.lineWidth * 0.32 * (1 - p));
        ctx.stroke();
        ctx.restore();
      }

      // B3. 放射狀白金尖銳爆裂光束 (Radial Starburst Rays — 仿 00:09 衝擊瞬間)
      for (let i = this.starbursts.length - 1; i >= 0; i--) {
        const sb = this.starbursts[i];
        if (sb.delay > 0) { sb.delay--; continue; }
        sb.age++;
        const p = sb.age / sb.maxAge;
        if (p >= 1) { this.starbursts.splice(i, 1); continue; }
        const reach = Math.sin(Math.min(1, p * 2.1) * Math.PI * 0.5);
        const fade = p < 0.25 ? 1 : (1 - (p - 0.25) / 0.75);
        ctx.save();
        ctx.translate(sb.x, sb.y);
        ctx.globalAlpha = Math.max(0, fade * 0.95);
        for (const ray of sb.rays) {
          const len = ray.len * reach;
          const halfW = ray.w * Math.max(0.12, 1 - p * 0.85);
          ctx.save();
          ctx.rotate(ray.ang);
          const g = ctx.createLinearGradient(0, 0, len, 0);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.35, sb.color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, -halfW);
          ctx.lineTo(len, 0);
          ctx.lineTo(0, halfW);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        // 核心白熱球
        const coreR = sb.coreR * (1 - p * 0.75);
        const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(4, coreR));
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.45, sb.color);
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(4, coreR), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // B4. 精細發光線條神龍（龍首、雙角、龍鬚、漸細發光流線龍身與光鱗！）
      for (let i = this.dragons.length - 1; i >= 0; i--) {
        const dr = this.dragons[i];
        if (dr.delay > 0) { dr.delay--; continue; }
        dr.age++;
        const p = dr.age / dr.maxAge;
        if (p >= 1) { this.dragons.splice(i, 1); continue; }
        const alpha = p < 0.15 ? p / 0.15 : (p > 0.72 ? (1 - p) / 0.28 : 1);

        // 計算龍身路徑點
        const pts = [];
        const samples = 34;
        const tailSpan = 0.44;
        for (let s = 0; s < samples; s++) {
          const frac = s / (samples - 1); // 0 = 龍首, 1 = 龍尾
          const t = Math.max(0, Math.min(1, p - frac * tailSpan));
          const pos = dr.pathFn(t, w, h);
          pts.push({ x: pos.x, y: pos.y, frac });
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 外暈粗光龍氣
        for (let s = 0; s < pts.length - 1; s++) {
          const width = (1 - pts[s].frac) * (dr.thickness || 26) + 2;
          ctx.strokeStyle = dr.color;
          ctx.lineWidth = width;
          ctx.shadowColor = dr.color;
          ctx.shadowBlur = 24;
          ctx.beginPath();
          ctx.moveTo(pts[s].x, pts[s].y);
          ctx.lineTo(pts[s + 1].x, pts[s + 1].y);
          ctx.stroke();
        }
        // 中層亮金龍脊線
        ctx.shadowBlur = 10;
        for (let s = 0; s < pts.length - 1; s++) {
          const width = (1 - pts[s].frac) * ((dr.thickness || 26) * 0.42) + 1.2;
          ctx.strokeStyle = '#fffbe6';
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(pts[s].x, pts[s].y);
          ctx.lineTo(pts[s + 1].x, pts[s + 1].y);
          ctx.stroke();
        }
        // 發光龍鱗／背鰭裝飾點
        for (let s = 2; s < pts.length - 3; s += 3) {
          const dx = pts[s - 1].x - pts[s + 1].x;
          const dy = pts[s - 1].y - pts[s + 1].y;
          const ang = Math.atan2(dy, dx) + Math.PI * 0.5;
          const fin = (1 - pts[s].frac) * 18;
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pts[s].x, pts[s].y);
          ctx.lineTo(pts[s].x + Math.cos(ang) * fin, pts[s].y + Math.sin(ang) * fin);
          ctx.stroke();
        }

        // 龍首剪影＋雙角＋飄揚龍鬚
        if (pts.length >= 2) {
          const head = pts[0];
          const neck = pts[2] || pts[1];
          const hAng = Math.atan2(head.y - neck.y, head.x - neck.x);
          ctx.save();
          ctx.translate(head.x, head.y);
          ctx.rotate(hAng);
          ctx.fillStyle = '#fffbe6';
          ctx.strokeStyle = dr.color;
          ctx.lineWidth = 3;
          ctx.shadowColor = dr.color;
          ctx.shadowBlur = 24;
          // 銳利龍首輪廓
          ctx.beginPath();
          ctx.moveTo(26, 0);
          ctx.lineTo(6, -13);
          ctx.lineTo(-14, -9);
          ctx.lineTo(-10, 0);
          ctx.lineTo(-14, 9);
          ctx.lineTo(6, 13);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // 雙龍角
          ctx.strokeStyle = '#fffbe6';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-4, -9); ctx.lineTo(-24, -22);
          ctx.moveTo(-4, 9);  ctx.lineTo(-24, 22);
          ctx.stroke();
          // 飄動長龍鬚
          const wag = Math.sin(dr.age * 0.45) * 9;
          ctx.strokeStyle = dr.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(16, -6); ctx.quadraticCurveTo(0, -24 + wag, -22, -26 - wag);
          ctx.moveTo(16, 6);  ctx.quadraticCurveTo(0, 24 - wag, -22, 26 + wag);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // B5. 弧形掌風／月牙劍氣光帶 (Curved Qi Ribbon Trails)
      for (let i = this.arcs.length - 1; i >= 0; i--) {
        const a = this.arcs[i];
        if (a.delay > 0) { a.delay--; continue; }
        a.age++;
        const p = a.age / a.maxAge;
        if (p >= 1) { this.arcs.splice(i, 1); continue; }
        const headAng = a.startAng + (a.endAng - a.startAng) * Math.min(1, p * 1.45);
        const tailAng = a.startAng + (a.endAng - a.startAng) * Math.max(0, (p - 0.22) * 1.28);
        const alpha = (1 - p) * 0.98;
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.scale(1, a.scaleY || 1);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.lineCap = 'round';
        ctx.strokeStyle = a.color;
        ctx.lineWidth = a.width * (1 - p * 0.35);
        ctx.shadowColor = a.color;
        ctx.shadowBlur = 26;
        ctx.beginPath();
        ctx.arc(0, 0, a.r + p * (a.expand || 24), Math.min(tailAng, headAng), Math.max(tailAng, headAng));
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(2, a.width * 0.36 * (1 - p * 0.4));
        ctx.stroke();
        ctx.restore();
      }

      // B6. 貫天光柱與彩虹雷射
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        if (b.delay > 0) { b.delay--; continue; }
        b.age++;
        const p = b.age / b.maxAge;
        if (p >= 1) { this.beams.splice(i, 1); continue; }
        const grow = Math.min(1, b.age / (b.growFrames || 4));
        const x2 = b.x1 + (b.x2 - b.x1) * grow;
        const y2 = b.y1 + (b.y2 - b.y1) * grow;
        const life = 1 - p;
        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 1.6);
        ctx.lineCap = 'round';
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * (0.35 + 0.65 * life);
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 28;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = '#fffbe6';
        ctx.lineWidth = Math.max(1.6, b.width * 0.38 * life);
        ctx.stroke();
        ctx.restore();
      }

      // B7. 動態正弦音波
      for (let i = this.waves.length - 1; i >= 0; i--) {
        const wv = this.waves[i];
        wv.age++;
        const life = 1 - wv.age / wv.maxAge;
        if (life <= 0) { this.waves.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 1.4);
        ctx.strokeStyle = wv.color;
        ctx.shadowColor = wv.color;
        ctx.shadowBlur = 20;
        ctx.lineWidth = wv.width;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 10) {
          const env = Math.sin((x / w) * Math.PI);
          const y = wv.y + Math.sin(x * wv.freq + wv.age * wv.speed + wv.phase) * wv.amp * env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // B8. 真氣閃電弧
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const bl = this.bolts[i];
        if (bl.delay > 0) { bl.delay--; continue; }
        bl.age++;
        const life = 1 - bl.age / bl.maxAge;
        if (life <= 0) { this.bolts.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 1.6);
        ctx.strokeStyle = bl.color;
        ctx.shadowColor = bl.color;
        ctx.shadowBlur = 20;
        ctx.lineWidth = bl.width * life;
        ctx.beginPath();
        const steps = 10;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const j = (s === 0 || s === steps) ? 0 : (Math.random() - 0.5) * bl.jag;
          const px = bl.x1 + (bl.x2 - bl.x1) * t + j;
          const py = bl.y1 + (bl.y2 - bl.y1) * t + j;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.2, bl.width * 0.35 * life);
        ctx.stroke();
        ctx.restore();
      }

      // B9. 前景餘燼金點、梅花五瓣、冰晶六角與聚氣流絲
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        if (p.delay > 0) { p.delay--; continue; }
        if (p.attractTo) {
          const dx = p.attractTo.x - p.x;
          const dy = p.attractTo.y - p.y;
          p.vx = p.vx * 0.86 + dx * 0.085;
          p.vy = p.vy * 0.86 + dy * 0.085;
          if (Math.hypot(dx, dy) < 16) p.alpha -= 0.16;
        }
        const ox = p.x;
        const oy = p.y;
        p.x += p.vx + (p.sway ? Math.sin(p.age * 0.14 + p.seed) * p.sway : 0);
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= p.drag || 0.985;
        p.age = (p.age || 0) + 1;
        p.alpha -= p.decay;
        p.rot += p.vrot;
        if (p.alpha <= 0.02) { this.particles.splice(i, 1); continue; }

        const flicker = p.flicker ? (0.65 + 0.35 * Math.sin(p.age * 0.5 + p.seed)) : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * flicker));

        if (p.trail) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.5, p.size * 0.45);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ox - p.vx * 2.2, oy - p.vy * 2.2);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }

        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        if (p.shape === 'petal') {
          // 優雅五瓣梅花瓣
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.65, p.size * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'crystal') {
          // 六角寒冰晶芒
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.2;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          for (let k = 0; k < 3; k++) {
            const a = (Math.PI * k) / 3;
            ctx.beginPath();
            ctx.moveTo(-Math.cos(a) * p.size, -Math.sin(a) * p.size);
            ctx.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size);
            ctx.stroke();
          }
        } else if (p.shape === 'ember') {
          // 發光碎金餘燼（白核心＋外暈）
          const eg = ctx.createRadialGradient(0, 0, 0.5, 0, 0, p.size);
          eg.addColorStop(0, '#ffffff');
          eg.addColorStop(0.45, p.color);
          eg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.text) {
          ctx.font = `900 ${p.size}px "Kaiti TC", "Noto Serif TC", serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          ctx.fillText(p.text, 0, 0);
        } else {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.globalCompositeOperation = 'source-over';

      if (
        this.inkClouds.length === 0 &&
        this.groundRings.length === 0 &&
        this.starbursts.length === 0 &&
        this.dragons.length === 0 &&
        this.arcs.length === 0 &&
        this.beams.length === 0 &&
        this.bolts.length === 0 &&
        this.particles.length === 0 &&
        this.flashes.length === 0 &&
        this.waves.length === 0
      ) {
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  // === 核心武俠特效原語 ===
  _spawnInkSmoke(cx, cy, count = 14, rgb = '10, 14, 24', delay = 0) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.2 + Math.random() * 3.2;
      this.inkClouds.push({
        x: cx + Math.cos(ang) * 28,
        y: cy + Math.sin(ang) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.7 - 0.4,
        r: 48 + Math.random() * 54,
        grow: 1.6 + Math.random() * 1.4,
        age: 0,
        maxAge: 68 + Math.floor(Math.random() * 24),
        maxAlpha: 0.62,
        rgb,
        delay: delay + Math.floor(Math.random() * 6),
      });
    }
  }

  _spawnChargeGather(cx, cy, color) {
    // 0-300ms 起手蓄力內縮光環＋聚氣流絲
    this.groundRings.push({ x: cx, y: cy + 56, rStart: 195, rEnd: 28, tilt: 0.34, color, lineWidth: 5, age: 0, maxAge: 18, delay: 0 });
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24;
      const d = 140 + Math.random() * 100;
      this.particles.push({
        x: cx + Math.cos(ang) * d,
        y: cy + Math.sin(ang) * d,
        vx: 0, vy: 0, gravity: 0, size: 5 + Math.random() * 4,
        color, alpha: 0.95, decay: 0.04, rot: 0, vrot: 0,
        shape: 'ember', trail: true, attractTo: { x: cx, y: cy }, delay: 0,
      });
    }
  }

  _spawnStarburst(x, y, color, count = 26, delay = 14, maxLen = 360) {
    const rays = [];
    for (let i = 0; i < count; i++) {
      rays.push({
        ang: (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16,
        len: maxLen * (0.45 + Math.random() * 0.75),
        w: 4 + Math.random() * 11,
      });
    }
    this.starbursts.push({ x, y, color, rays, coreR: 92, age: 0, maxAge: 32, delay });
  }

  _spawnEmbers(cx, cy, color, count = 36, delay = 16) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 6.5;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 180,
        y: cy + (Math.random() - 0.5) * 140,
        vx: Math.cos(ang) * spd * 0.55,
        vy: -1.4 - Math.random() * 3.2,
        gravity: -0.02,
        drag: 0.985,
        size: 4 + Math.random() * 8,
        color: i % 3 === 0 ? '#fffbe6' : color,
        alpha: 1,
        decay: 0.0085 + Math.random() * 0.007,
        rot: 0, vrot: 0,
        shape: 'ember',
        sway: 0.7 + Math.random() * 1.1,
        flicker: true,
        seed: Math.random() * 20,
        delay: delay + Math.floor(Math.random() * 16),
      });
    }
  }

  burst(x, y, color = '#facc15', count = 32, texts = null) {
    this.init();
    this._spawnStarburst(x, y, color, 18, 0, 220);
    this.groundRings.push({ x, y, rStart: 12, rEnd: 165, tilt: 0.55, color, lineWidth: 5, age: 0, maxAge: 28, delay: 0 });
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 3.5 + Math.random() * 8.5;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2,
        gravity: 0.18,
        size: texts ? 18 + Math.random() * 12 : 6 + Math.random() * 6,
        color: i % 3 === 0 ? '#fffbe6' : color,
        alpha: 1,
        decay: 0.016 + Math.random() * 0.012,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 0.2,
        text: texts ? texts[i % texts.length] : null,
        shape: texts ? null : 'ember',
        delay: 0,
      });
    }
    this._startLoop();
  }

  doubleJokerExplosion() {
    this.init();
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.46;
    this._spawnInkSmoke(cx, cy, 18, '18, 8, 30', 0);
    this._spawnStarburst(cx, cy, '#a855f7', 30, 0, 420);
    this.flashes.push({ color: '#c084fc', alpha: 0.72, age: 0, maxAge: 24, delay: 0 });
    for (let i = 0; i < 8; i++) {
      this.bolts.push({ x1: cx, y1: cy, x2: Math.random() * window.innerWidth, y2: Math.random() * window.innerHeight, color: i % 2 ? '#a855f7' : '#facc15', width: 7, jag: 40, age: 0, maxAge: 30, delay: i * 2 });
    }
    this._spawnEmbers(cx, cy, '#facc15', 40, 4);
    this.screenShake(true);
    this._startLoop();
  }

  victoryConfetti() {
    this.init();
    const w = window.innerWidth;
    const colors = ['#facc15', '#22d3ee', '#f43f5e', '#a855f7', '#34d399'];
    for (let i = 0; i < 80; i++) {
      this.particles.push({
        x: Math.random() * w,
        y: -20 - Math.random() * 160,
        vx: (Math.random() - 0.5) * 4,
        vy: 3 + Math.random() * 5,
        gravity: 0.06,
        size: 8 + Math.random() * 10,
        color: colors[i % colors.length],
        alpha: 1,
        decay: 0.0055,
        rot: Math.random() * 6,
        vrot: 0.15,
        shape: 'ember',
        sway: 1.2,
        flicker: true,
        seed: Math.random() * 20,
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
      this.burst(cx, cy, isKO ? '#facc15' : '#f43f5e', 34, ['💔', '❤️', isKO ? '💥' : '-1']);
      this.screenShake(isKO);
    }, 360);
    setTimeout(() => {
      wrap.classList.add('fading');
      setTimeout(() => wrap.remove(), 260);
    }, 1080);
  }

  playFeintWinFX(playerName) {
    this.init();
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.48;
    this._spawnInkSmoke(cx, cy, 12, '10, 14, 24', 0);
    this._spawnStarburst(cx, cy, '#facc15', 22, 6, 300);
    this._spawnEmbers(cx, cy, '#facc15', 36, 10);
    this._startLoop();
    this._showWuxiaStage({
      playerName,
      title: '虛招・空城計',
      seal: '大成',
      origin: '省下真秘笈照樣勝出（＋1 令・補抽秘笈）',
      quote: '「兵不厭詐，以虛御實！」',
      color: '#facc15',
      totemHtml: WUXIA_TOTEMS.bagua('#facc15', '#22d3ee'),
      duration: 1650,
    });
  }

  // === 全 24 種金庸武學「電影級水墨真氣實機演繹」===
  playManualMoveFX(manualId, playerName, manual, isReversal = false) {
    this.init();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w * 0.5;
    const cy = h * 0.52;
    const maxR = Math.max(w, h) * 0.62;
    const color = manual?.color || '#facc15';
    let totemHtml = '';
    let seal = isReversal ? '逆轉' : '奧義';

    // Beat 1 (0–280ms): 起手聚氣壓縮＋底層濃墨氣霧滾動
    this._spawnChargeGather(cx, cy, color);
    this._spawnInkSmoke(cx, cy, 16, '8, 12, 22', 4);

    // Beat 2 & 3 (280–1600ms): 依 24 種金庸武學各自綻放專屬真氣巨像與特效！
    switch (manualId) {
      case 'xianglong': { // 🐉 降龍十八掌（致敬影片原味：三條發光金龍盤旋升騰＋金光巨掌＋白金放射爆裂！）
        const g1 = '#f59e0b';
        const g2 = '#fde047';
        totemHtml = WUXIA_TOTEMS.palm(g2, g1);
        seal = '掌震';
        // 三條立體盤旋發光金龍（左龍、右龍、中龍騰天！）
        this.dragons.push({
          color: g2, thickness: 30, age: 0, maxAge: 64, delay: 3,
          pathFn: (t, W, H) => ({
            x: W * 0.5 + Math.sin(t * Math.PI * 2.8) * (W * 0.36) - (1 - t) * 26,
            y: H * (0.94 - t * 0.88) + Math.cos(t * Math.PI * 2.8) * 32,
          }),
        });
        this.dragons.push({
          color: '#fb923c', thickness: 26, age: 0, maxAge: 64, delay: 7,
          pathFn: (t, W, H) => ({
            x: W * 0.5 - Math.sin(t * Math.PI * 2.8) * (W * 0.36) + (1 - t) * 26,
            y: H * (0.92 - t * 0.86) - Math.cos(t * Math.PI * 2.8) * 28,
          }),
        });
        this.dragons.push({
          color: '#fffbe6', thickness: 24, age: 0, maxAge: 60, delay: 11,
          pathFn: (t, W, H) => ({
            x: W * 0.5 + Math.sin(t * Math.PI * 4) * (W * 0.16),
            y: H * (0.96 - t * 0.94),
          }),
        });
        // 地面 3D 氣浪擴散＋中心白金放射爆裂
        for (let i = 0; i < 5; i++) {
          this.groundRings.push({ x: cx, y: cy + 64, rStart: 22, rEnd: 310 + i * 32, tilt: 0.34, color: i % 2 ? g2 : g1, lineWidth: 8 - i, age: 0, maxAge: 42, delay: 10 + i * 4 });
        }
        this._spawnStarburst(cx, cy, g2, 34, 12, maxR * 1.1);
        this.flashes.push({ color: g1, alpha: 0.7, age: 0, maxAge: 28, delay: 12 });
        this._spawnEmbers(cx, cy, g2, 58, 14);
        setTimeout(() => this.screenShake(true), 210);
        break;
      }

      case 'dugu': { // 🗡️ 獨孤九劍（9 道極速青白月牙劍氣弧連斬＋太虛神劍劈天！）
        totemHtml = WUXIA_TOTEMS.sword('#22d3ee', '#38bdf8');
        seal = '破招';
        for (let k = 0; k < 9; k++) {
          const ang = (Math.PI * 2 * k) / 9;
          this.arcs.push({
            x: cx + (Math.random() - 0.5) * 90,
            y: cy + (Math.random() - 0.5) * 90,
            r: 85 + Math.random() * 110,
            startAng: ang,
            endAng: ang + 1.85,
            scaleY: 0.55 + Math.random() * 0.45,
            color: k === 8 ? '#fef08a' : '#22d3ee',
            width: k === 8 ? 22 : 11,
            expand: 42,
            age: 0,
            maxAge: 24,
            delay: 8 + k * 3,
          });
        }
        this.beams.push({ x1: cx, y1: 0, x2: cx, y2: h, color: '#22d3ee', width: 44, age: 0, maxAge: 34, growFrames: 4, delay: 22 });
        this._spawnStarburst(cx, cy, '#22d3ee', 28, 22, maxR);
        this.flashes.push({ color: '#38bdf8', alpha: 0.58, age: 0, maxAge: 24, delay: 22 });
        this._spawnEmbers(cx, cy, '#67e8f9', 42, 22);
        setTimeout(() => this.screenShake(true), 320);
        break;
      }

      case 'douzhuan': { // 🌌 斗轉星移（巨型星河八卦逆轉＋雙條星辰青紫光龍迴旋逆打！）
        totemHtml = WUXIA_TOTEMS.bagua('#38bdf8', '#c084fc');
        seal = '星移';
        this.dragons.push({
          color: '#38bdf8', thickness: 22, age: 0, maxAge: 70, delay: 10,
          pathFn: (t, W, H) => {
            const ang = -t * Math.PI * 3.4;
            const r = (1 - t * 0.55) * Math.min(W, H) * 0.42;
            return { x: W * 0.5 + Math.cos(ang) * r, y: H * 0.52 + Math.sin(ang) * r * 0.72 };
          },
        });
        this.dragons.push({
          color: '#c084fc', thickness: 20, age: 0, maxAge: 70, delay: 14,
          pathFn: (t, W, H) => {
            const ang = Math.PI - t * Math.PI * 3.4;
            const r = (1 - t * 0.55) * Math.min(W, H) * 0.42;
            return { x: W * 0.5 + Math.cos(ang) * r, y: H * 0.52 + Math.sin(ang) * r * 0.72 };
          },
        });
        this._spawnStarburst(cx, cy, '#38bdf8', 28, 18, maxR);
        this.flashes.push({ color: '#818cf8', alpha: 0.6, age: 0, maxAge: 28, delay: 18 });
        this._spawnEmbers(cx, cy, '#c084fc', 46, 20);
        setTimeout(() => this.screenShake(true), 280);
        break;
      }

      case 'qiankun': { // ☯️ 乾坤大挪移（立體黑白太極陣＋陰陽雙龍顛倒乾坤！）
        totemHtml = WUXIA_TOTEMS.bagua('#ffffff', '#818cf8');
        seal = '乾坤';
        this.dragons.push({
          color: '#ffffff', thickness: 22, age: 0, maxAge: 68, delay: 10,
          pathFn: (t, W, H) => {
            const a = t * Math.PI * 3;
            return { x: W * 0.5 + Math.cos(a) * 145, y: H * 0.52 + Math.sin(a) * 95 };
          },
        });
        this.dragons.push({
          color: '#818cf8', thickness: 22, age: 0, maxAge: 68, delay: 10,
          pathFn: (t, W, H) => {
            const a = Math.PI + t * Math.PI * 3;
            return { x: W * 0.5 + Math.cos(a) * 145, y: H * 0.52 + Math.sin(a) * 95 };
          },
        });
        for (let i = 0; i < 4; i++) {
          this.groundRings.push({ x: cx, y: cy + 56, rStart: 20, rEnd: 280, tilt: 0.35, color: i % 2 ? '#ffffff' : '#818cf8', lineWidth: 6, age: 0, maxAge: 42, delay: 14 + i * 5 });
        }
        this._spawnStarburst(cx, cy, '#ffffff', 24, 18, maxR);
        this._spawnEmbers(cx, cy, '#a5b4fc', 40, 18);
        setTimeout(() => this.screenShake(true), 280);
        break;
      }

      case 'taiji': { // 🌀 太極拳（青白太極柔陣弧形導流＋金色反彈氣浪！）
        totemHtml = WUXIA_TOTEMS.bagua('#67e8f9', '#facc15');
        seal = '化勁';
        for (let i = 0; i < 4; i++) {
          this.arcs.push({ x: cx, y: cy, r: 95 + i * 28, startAng: i * 1.5, endAng: i * 1.5 + 4.4, scaleY: 0.72, color: i % 2 ? '#67e8f9' : '#fffbe6', width: 14, expand: 30, age: 0, maxAge: 42, delay: 10 + i * 4 });
        }
        this.beams.push({ x1: cx, y1: cy, x2: cx, y2: 0, color: '#facc15', width: 42, age: 0, maxAge: 36, growFrames: 5, delay: 20 });
        this._spawnStarburst(cx, cy, '#67e8f9', 22, 20, maxR * 0.9);
        this._spawnEmbers(cx, cy, '#67e8f9', 36, 20);
        break;
      }

      case 'zuoyou': { // 👐 左右互搏（左右雙色月牙掌勁對衝合擊！）
        totemHtml = WUXIA_TOTEMS.palm('#22d3ee', '#facc15');
        seal = '雙絕';
        this.arcs.push({ x: cx - 70, y: cy, r: 120, startAng: -1.3, endAng: 1.3, scaleY: 1, color: '#22d3ee', width: 22, expand: 48, age: 0, maxAge: 34, delay: 10 });
        this.arcs.push({ x: cx + 70, y: cy, r: 120, startAng: Math.PI - 1.3, endAng: Math.PI + 1.3, scaleY: 1, color: '#facc15', width: 22, expand: 48, age: 0, maxAge: 34, delay: 12 });
        this._spawnStarburst(cx, cy, '#22d3ee', 26, 16, maxR);
        this._spawnEmbers(cx, cy, '#facc15', 42, 18);
        setTimeout(() => this.screenShake(true), 240);
        break;
      }

      case 'zhemei': { // 🌸 天山折梅手（霓虹粉紅絲帶弧線＋70 片飄舞五瓣梅花花瓣！）
        totemHtml = WUXIA_TOTEMS.lotus('#f472b6', '#fbcfe8');
        seal = '折梅';
        for (let k = 0; k < 4; k++) {
          this.arcs.push({ x: cx, y: cy, r: 100 + k * 34, startAng: k * 1.2, endAng: k * 1.2 + 2.6, scaleY: 0.65, color: k % 2 ? '#f472b6' : '#fff1f2', width: 13, expand: 46, age: 0, maxAge: 38, delay: 8 + k * 4 });
        }
        for (let i = 0; i < 72; i++) {
          this.particles.push({
            x: Math.random() * w,
            y: -20 - Math.random() * 140,
            vx: (Math.random() - 0.5) * 4.5,
            vy: 2.2 + Math.random() * 4.2,
            gravity: 0.03,
            size: 10 + Math.random() * 10,
            color: i % 2 ? '#f472b6' : '#fbcfe8',
            alpha: 1,
            decay: 0.009,
            rot: Math.random() * 6,
            vrot: 0.14,
            shape: 'petal',
            sway: 1.8,
            seed: Math.random() * 20,
            delay: 6 + Math.floor(Math.random() * 18),
          });
        }
        this._spawnStarburst(cx, cy, '#f472b6', 20, 14, maxR * 0.85);
        break;
      }

      case 'jinzhong': { // 🔔 金鐘罩（巨型黃金神鐘鎮場＋五層 3D 護體震波！）
        totemHtml = WUXIA_TOTEMS.bell('#fbbf24', '#f59e0b');
        seal = '護體';
        for (let i = 0; i < 6; i++) {
          this.groundRings.push({ x: cx, y: cy + 70, rStart: 30, rEnd: 310 + i * 24, tilt: 0.32, color: i % 2 ? '#fde047' : '#f59e0b', lineWidth: 8 - i * 0.8, age: 0, maxAge: 46, delay: 12 + i * 5, dash: i % 2 ? [14, 8] : null });
        }
        this._spawnStarburst(cx, cy, '#fbbf24', 24, 14, maxR * 0.9);
        this.flashes.push({ color: '#fbbf24', alpha: 0.55, age: 0, maxAge: 28, delay: 14 });
        this._spawnEmbers(cx, cy, '#fde047', 44, 16);
        setTimeout(() => this.screenShake(true), 240);
        break;
      }

      case 'lingbo': { // 💨 凌波微步（八步卦位疾閃青光軌跡＋飄逸氣流環）
        totemHtml = WUXIA_TOTEMS.bagua('#34d399', '#22d3ee');
        seal = '微步';
        const pts = [[w * 0.12, h * 0.8], [w * 0.86, h * 0.66], [w * 0.14, h * 0.52], [w * 0.86, h * 0.38], [w * 0.2, h * 0.22], [w * 0.8, h * 0.14]];
        for (let i = 0; i < pts.length - 1; i++) {
          this.beams.push({ x1: pts[i][0], y1: pts[i][1], x2: pts[i + 1][0], y2: pts[i + 1][1], color: i % 2 ? '#34d399' : '#22d3ee', width: 14, age: 0, maxAge: 38, growFrames: 3, delay: 8 + i * 4 });
          this.groundRings.push({ x: pts[i + 1][0], y: pts[i + 1][1], rStart: 8, rEnd: 78, tilt: 0.4, color: '#34d399', lineWidth: 4, age: 0, maxAge: 26, delay: 10 + i * 4 });
        }
        this._spawnEmbers(cx, cy, '#34d399', 40, 14);
        break;
      }

      case 'shenxing': { // 🏃 神行百變（濃墨煙遁＋翡翠生機光環）
        totemHtml = WUXIA_TOTEMS.lotus('#4ade80', '#94a3b8');
        seal = '百變';
        this._spawnInkSmoke(cx, cy, 22, '20, 30, 38', 6);
        for (let i = 0; i < 4; i++) {
          this.groundRings.push({ x: cx, y: cy + 56, rStart: 18, rEnd: 260, tilt: 0.35, color: '#4ade80', lineWidth: 6, age: 0, maxAge: 40, delay: 12 + i * 5 });
        }
        this._spawnEmbers(cx, cy, '#4ade80', 42, 14);
        break;
      }

      case 'yijin': { // ✨ 易筋經（通天佛光金綠聖柱＋旋轉蓮花法陣＋60 顆上升神聖光點）
        totemHtml = WUXIA_TOTEMS.lotus('#34d399', '#fde047');
        seal = '洗髓';
        this.beams.push({ x1: cx, y1: 0, x2: cx, y2: h, color: '#10b981', width: 120, age: 0, maxAge: 60, growFrames: 7, delay: 8 });
        this.beams.push({ x1: cx, y1: 0, x2: cx, y2: h, color: '#fef08a', width: 42, age: 0, maxAge: 60, growFrames: 7, delay: 10 });
        for (let i = 0; i < 4; i++) {
          this.groundRings.push({ x: cx, y: cy + 68, rStart: 24, rEnd: 270, tilt: 0.32, color: i % 2 ? '#fef08a' : '#34d399', lineWidth: 6, age: 0, maxAge: 46, delay: 10 + i * 6 });
        }
        this._spawnEmbers(cx, cy + 80, '#fde047', 58, 12);
        break;
      }

      case 'huagong': { // 🧪 化功大法（劇毒幽綠黑霧＋交叉封印光鏈＋閃電腐蝕！）
        totemHtml = WUXIA_TOTEMS.bagua('#a3e635', '#a855f7');
        seal = '化功';
        this._spawnInkSmoke(cx, cy, 20, '24, 38, 14', 4);
        this.beams.push({ x1: 0, y1: 0, x2: w, y2: h, color: '#a3e635', width: 24, age: 0, maxAge: 46, growFrames: 5, delay: 10 });
        this.beams.push({ x1: w, y1: 0, x2: 0, y2: h, color: '#a855f7', width: 24, age: 0, maxAge: 46, growFrames: 5, delay: 13 });
        for (let i = 0; i < 8; i++) {
          this.bolts.push({ x1: cx, y1: cy, x2: Math.random() * w, y2: Math.random() * h, color: i % 2 ? '#a3e635' : '#a855f7', width: 6, jag: 38, age: 0, maxAge: 34, delay: 14 + i * 2 });
        }
        this._spawnStarburst(cx, cy, '#a3e635', 24, 16, maxR);
        this._spawnEmbers(cx, cy, '#a3e635', 42, 18);
        setTimeout(() => this.screenShake(true), 260);
        break;
      }

      case 'xixing': { // 🕳️ 吸星大法（紫碧雙渦旋黑洞狂吸 90 道流光星絲！）
        totemHtml = WUXIA_TOTEMS.bagua('#2dd4bf', '#c084fc');
        seal = '吸星';
        for (let i = 0; i < 5; i++) {
          this.groundRings.push({ x: cx, y: cy, rStart: 320, rEnd: 18, tilt: 0.72, color: i % 2 ? '#2dd4bf' : '#c084fc', lineWidth: 6, age: 0, maxAge: 36, delay: 6 + i * 6 });
        }
        for (let i = 0; i < 90; i++) {
          const ang = (Math.PI * 2 * i) / 90 + Math.random() * 0.2;
          const dist = 190 + Math.random() * 240;
          this.particles.push({
            x: cx + Math.cos(ang) * dist,
            y: cy + Math.sin(ang) * dist,
            vx: -Math.sin(ang) * 7,
            vy: Math.cos(ang) * 7,
            gravity: 0,
            size: 6 + Math.random() * 6,
            color: i % 2 ? '#2dd4bf' : '#c084fc',
            alpha: 1,
            decay: 0.011,
            rot: 0, vrot: 0,
            shape: 'ember',
            trail: true,
            attractTo: { x: cx, y: cy },
            delay: 4 + Math.floor(Math.random() * 18),
          });
        }
        this._spawnStarburst(cx, cy, '#c084fc', 24, 24, maxR * 0.9);
        setTimeout(() => this.screenShake(true), 360);
        break;
      }

      case 'liumai': { // ⚡ 六脈神劍（六道彩虹高能無形劍氣貫射＋6 連環白熱爆裂！）
        totemHtml = WUXIA_TOTEMS.sword('#f43f5e', '#22d3ee');
        seal = '六脈';
        const sixColors = ['#f43f5e', '#fb923c', '#facc15', '#34d399', '#22d3ee', '#c084fc'];
        for (let i = 0; i < 6; i++) {
          const sx = w * (0.08 + i * 0.168);
          const tx = cx + (i - 2.5) * 34;
          const ty = h * 0.24;
          this.beams.push({ x1: sx, y1: h, x2: tx, y2: ty, color: sixColors[i], width: 20, age: 0, maxAge: 46, growFrames: 4, delay: 8 + i * 3 });
          this._spawnStarburst(tx, ty, sixColors[i], 14, 12 + i * 3, 180);
        }
        this._spawnEmbers(cx, cy, '#facc15', 46, 18);
        setTimeout(() => this.screenShake(true), 240);
        break;
      }

      case 'anran': { // 💔 黯然銷魂掌（深紫墨浪＋紫紅天雷＋巨型孤掌鎮壓！）
        totemHtml = WUXIA_TOTEMS.palm('#e879f9', '#f43f5e');
        seal = '銷魂';
        this._spawnInkSmoke(cx, cy, 18, '26, 8, 36', 4);
        for (let i = 0; i < 7; i++) {
          this.bolts.push({ x1: w * (0.1 + i * 0.13), y1: 0, x2: cx + (Math.random() - 0.5) * 140, y2: h, color: i % 2 ? '#e879f9' : '#f43f5e', width: 7, jag: 40, age: 0, maxAge: 38, delay: 8 + i * 2 });
        }
        this._spawnStarburst(cx, cy, '#e879f9', 30, 14, maxR);
        this.flashes.push({ color: '#e879f9', alpha: 0.6, age: 0, maxAge: 28, delay: 14 });
        this._spawnEmbers(cx, cy, '#f43f5e', 48, 18);
        setTimeout(() => this.screenShake(true), 240);
        break;
      }

      case 'dagou': { // 🎋 打狗棒法（翠綠竹影八字連環旋弧＋金色令氣衝天！）
        totemHtml = WUXIA_TOTEMS.sword('#4ade80', '#facc15');
        seal = '打狗';
        for (let k = 0; k < 6; k++) {
          this.arcs.push({
            x: cx, y: cy, r: 95 + k * 24,
            startAng: k * 1.1, endAng: k * 1.1 + 3.2,
            scaleY: 0.58, color: k % 2 ? '#4ade80' : '#facc15',
            width: 16, expand: 42, age: 0, maxAge: 34, delay: 8 + k * 3,
          });
        }
        this._spawnStarburst(cx, cy, '#4ade80', 24, 16, maxR * 0.9);
        this._spawnEmbers(cx, cy, '#facc15', 44, 18);
        setTimeout(() => this.screenShake(true), 260);
        break;
      }

      case 'jiuyang': { // ☀️ 九陽神功（熾烈金陽蓮花法陣＋16 道日冕烈焰爆射！）
        totemHtml = WUXIA_TOTEMS.lotus('#fde047', '#f97316');
        seal = '九陽';
        for (let i = 0; i < 6; i++) {
          this.groundRings.push({ x: cx, y: cy + 56, rStart: 20, rEnd: 320, tilt: 0.36, color: i % 2 ? '#fde047' : '#f97316', lineWidth: 7, age: 0, maxAge: 44, delay: 10 + i * 4 });
        }
        this._spawnStarburst(cx, cy, '#facc15', 36, 12, maxR * 1.15);
        this.flashes.push({ color: '#fde047', alpha: 0.7, age: 0, maxAge: 30, delay: 12 });
        this._spawnEmbers(cx, cy, '#f97316', 58, 16);
        setTimeout(() => this.screenShake(true), 220);
        break;
      }

      case 'jiuyin': { // 💀 九陰白骨爪（五道血紅幽紫弧形利爪狠狠撕裂濃墨！）
        totemHtml = WUXIA_TOTEMS.palm('#f43f5e', '#a855f7');
        seal = '九陰';
        this._spawnInkSmoke(cx, cy, 18, '28, 6, 18', 4);
        for (let i = 0; i < 5; i++) {
          const off = (i - 2) * 34;
          this.beams.push({ x1: cx - 175 + off, y1: cy - 210 - off * 0.2, x2: cx + 175 + off, y2: cy + 210 - off * 0.2, color: i % 2 ? '#a855f7' : '#f43f5e', width: 16, age: 0, maxAge: 38, growFrames: 4, delay: 10 + i * 2 });
        }
        this._spawnStarburst(cx, cy, '#f43f5e', 24, 16, maxR);
        this._spawnEmbers(cx, cy, '#f43f5e', 44, 18);
        setTimeout(() => this.screenShake(true), 240);
        break;
      }

      case 'kuihua': { // 🌺 葵花寶典（45 道緋紅金針極速掠影＋漫天紅瓣斬光！）
        totemHtml = WUXIA_TOTEMS.sword('#ec4899', '#facc15');
        seal = '極速';
        for (let i = 0; i < 42; i++) {
          const yPos = h * (0.06 + Math.random() * 0.88);
          const fromL = i % 2 === 0;
          this.beams.push({
            x1: fromL ? 0 : w, y1: yPos,
            x2: fromL ? w : 0, y2: yPos + (Math.random() - 0.5) * 140,
            color: i % 4 === 0 ? '#facc15' : '#ec4899',
            width: i % 5 === 0 ? 7 : 3.2,
            age: 0, maxAge: 24, growFrames: 2,
            delay: 6 + Math.floor(i * 0.8),
          });
        }
        for (let i = 0; i < 46; i++) {
          this.particles.push({
            x: Math.random() * w, y: -20 - Math.random() * 100,
            vx: (Math.random() - 0.5) * 6, vy: 3 + Math.random() * 5,
            gravity: 0.04, size: 10 + Math.random() * 9,
            color: '#f43f5e', alpha: 1, decay: 0.011,
            rot: Math.random() * 6, vrot: 0.2, shape: 'petal', sway: 1.5, seed: i, delay: 8,
          });
        }
        this._spawnStarburst(cx, cy, '#ec4899', 26, 16, maxR);
        setTimeout(() => this.screenShake(true), 240);
        break;
      }

      case 'beiming': { // 🌊 北冥神功（碧海藍紫水龍怒捲巨浪漩渦！）
        totemHtml = WUXIA_TOTEMS.bagua('#38bdf8', '#a855f7');
        seal = '北冥';
        this.dragons.push({
          color: '#38bdf8', thickness: 28, age: 0, maxAge: 72, delay: 8,
          pathFn: (t, W, H) => ({
            x: W * 0.5 + Math.sin(t * Math.PI * 3.2) * (W * 0.38),
            y: H * (0.95 - t * 0.88),
          }),
        });
        for (let i = 0; i < 5; i++) {
          this.groundRings.push({ x: cx, y: cy + 56, rStart: 300, rEnd: 24, tilt: 0.38, color: i % 2 ? '#38bdf8' : '#a855f7', lineWidth: 7, age: 0, maxAge: 40, delay: 10 + i * 5 });
        }
        this._spawnStarburst(cx, cy, '#38bdf8', 26, 18, maxR);
        this._spawnEmbers(cx, cy, '#38bdf8', 46, 18);
        setTimeout(() => this.screenShake(true), 280);
        break;
      }

      case 'bihai': { // 🪈 碧海潮生曲（五重海潮音律正弦波＋青紫音波擴散）
        totemHtml = WUXIA_TOTEMS.lotus('#c084fc', '#22d3ee');
        seal = '潮生';
        for (let k = 0; k < 5; k++) {
          this.waves.push({
            y: h * (0.22 + k * 0.14),
            amp: 34 + k * 7,
            freq: 0.02 + k * 0.004,
            speed: 0.24 + k * 0.03,
            phase: k * 1.4,
            color: k % 2 ? '#c084fc' : '#22d3ee',
            width: 5.5,
            age: 0,
            maxAge: 68,
          });
        }
        for (let i = 0; i < 5; i++) {
          this.groundRings.push({ x: cx, y: cy, rStart: 20, rEnd: 300, tilt: 0.55, color: i % 2 ? '#c084fc' : '#22d3ee', lineWidth: 5, age: 0, maxAge: 46, delay: 10 + i * 6, dash: [14, 10] });
        }
        this._spawnEmbers(cx, cy, '#c084fc', 42, 14);
        break;
      }

      case 'shengsifu': { // ❄️ 生死符（12 道寒冰光錐齊射＋六角冰晶風暴！）
        totemHtml = WUXIA_TOTEMS.bagua('#60a5fa', '#e0f2fe');
        seal = '寒符';
        for (let i = 0; i < 12; i++) {
          const ang = (Math.PI * 2 * i) / 12;
          this.beams.push({ x1: cx + Math.cos(ang) * maxR, y1: cy + Math.sin(ang) * maxR, x2: cx, y2: cy, color: i % 2 ? '#60a5fa' : '#ffffff', width: 12, age: 0, maxAge: 38, growFrames: 5, delay: 8 + i * 2 });
        }
        for (let i = 0; i < 42; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 2.5 + Math.random() * 8;
          this.particles.push({
            x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            gravity: 0.04, size: 10 + Math.random() * 12, color: i % 2 ? '#93c5fd' : '#ffffff',
            alpha: 1, decay: 0.014, rot: Math.random() * 6, vrot: 0.16, shape: 'crystal', delay: 14,
          });
        }
        this._spawnStarburst(cx, cy, '#60a5fa', 24, 14, maxR);
        setTimeout(() => this.screenShake(true), 240);
        break;
      }

      case 'hamagong': { // 🐸 蛤蟆功（青蛙武林壓軸神功：金綠蛙皇法相＋雙金綠龍氣＋7層3D震地氣浪！）
        totemHtml = WUXIA_TOTEMS.frog('#84cc16', '#facc15');
        seal = '蛙聖';
        this.dragons.push({
          color: '#84cc16', thickness: 26, age: 0, maxAge: 70, delay: 10,
          pathFn: (t, W, H) => ({
            x: W * 0.5 + Math.sin(t * Math.PI * 3) * (W * 0.34),
            y: H * (0.94 - t * 0.86),
          }),
        });
        this.dragons.push({
          color: '#facc15', thickness: 22, age: 0, maxAge: 70, delay: 13,
          pathFn: (t, W, H) => ({
            x: W * 0.5 - Math.sin(t * Math.PI * 3) * (W * 0.34),
            y: H * (0.94 - t * 0.86),
          }),
        });
        for (let i = 0; i < 7; i++) {
          this.groundRings.push({ x: cx, y: cy + 72, rStart: 18, rEnd: 330 + i * 24, tilt: 0.32, color: i % 2 ? '#84cc16' : '#facc15', lineWidth: 9 - i, age: 0, maxAge: 46, delay: 12 + i * 4 });
        }
        this._spawnStarburst(cx, cy, '#84cc16', 34, 14, maxR * 1.1);
        this.flashes.push({ color: '#84cc16', alpha: 0.65, age: 0, maxAge: 28, delay: 14 });
        this._spawnEmbers(cx, cy, '#bef264', 56, 18);
        setTimeout(() => this.screenShake(true), 240);
        break;
      }

      case 'yiyangzhi': { // ☝️ 一陽指（貫天純金指勁光柱＋點穴八卦定身法陣！）
        totemHtml = WUXIA_TOTEMS.sword('#fbbf24', '#ffffff');
        seal = '點穴';
        this.beams.push({ x1: cx, y1: h, x2: cx, y2: 0, color: '#fbbf24', width: 52, age: 0, maxAge: 46, growFrames: 4, delay: 10 });
        for (let i = 0; i < 5; i++) {
          this.groundRings.push({ x: cx, y: cy, rStart: 16, rEnd: 260, tilt: 0.65, color: i % 2 ? '#fde047' : '#ffffff', lineWidth: 7 - i, age: 0, maxAge: 40, delay: 12 + i * 4, dash: i % 2 ? [10, 8] : null });
        }
        this._spawnStarburst(cx, cy, '#fde047', 28, 12, maxR);
        this._spawnEmbers(cx, cy, '#fef08a', 46, 16);
        setTimeout(() => this.screenShake(true), 220);
        break;
      }

      default:
        this._spawnStarburst(cx, cy, color, 24, 10, maxR);
        this._spawnEmbers(cx, cy, color, 36, 14);
        break;
    }

    this._startLoop();
    this._showWuxiaStage({
      playerName,
      title: manual.name,
      seal,
      origin: manual.origin,
      quote: manual.quote,
      color,
      totemHtml,
      duration: 1950,
    });
  }

  showManualBanner(playerName, manual, isReversal = false) {
    this.playManualMoveFX(manual?.id, playerName, manual, isReversal);
  }

  // 電影級「飛白濃墨毛筆橫幅＋朱紅印章＋發光真氣巨像」舞台（無笨重方框遮擋特效！）
  _showWuxiaStage({ playerName, title, seal, origin, quote, color, totemHtml, duration = 1950 }) {
    const existing = document.getElementById('manual-banner-overlay');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'manual-banner-overlay';
    el.className = 'wuxia-cinematic-overlay';
    el.style.setProperty('--m-color', color || '#facc15');
    el.innerHTML = `
      <div class="wuxia-totem-stage">${totemHtml || ''}</div>
      <div class="wuxia-ink-banner">
        <svg class="ink-brush-bg" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M18,22 Q120,6 280,14 T574,10 L594,34 Q572,56 588,82 L552,102 Q410,114 240,104 T22,110 L4,78 Q24,52 10,32 Z" fill="#06080f" fill-opacity="0.9"/>
          <path d="M28,28 Q180,16 340,22 T566,20" stroke="${color}" stroke-width="2.2" stroke-opacity="0.7" fill="none"/>
          <path d="M36,96 Q210,106 380,98 T548,94" stroke="#fffbe6" stroke-width="1.4" stroke-opacity="0.45" fill="none"/>
        </svg>
        <div class="ink-banner-content">
          <div class="ink-caster">${playerName} ・ ${origin}</div>
          <div class="ink-title-row">
            <span class="ink-calligraphy">${title}</span>
            <span class="ink-seal">${seal || '奧義'}</span>
          </div>
          <div class="ink-quote">${quote}</div>
        </div>
      </div>
    `;
    document.body.appendChild(el);
    setTimeout(() => {
      el.classList.add('fading-out');
      setTimeout(() => el.remove(), 340);
    }, duration);
  }
}

export const fx = new WulinFXEngine();
