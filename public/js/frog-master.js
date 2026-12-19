// 《青蛙武林野球拳》吉祥物「霓虹蛙掌門」互動武林裁判組件
// 結合原版荷官青蛙立繪 + 動態賽博武俠斗笠 + 懸浮公轉金球 + 氣泡吐槽解說

class FrogMasterWidget {
  constructor() {
    this.el = null;
    this.bubbleEl = null;
    this.enabled = true;
    this.hideTimer = null;
    this.pos = { x: null, y: null };
    this.dragging = false;
  }

  init() {
    if (this.el) return;
    const root = document.createElement('div');
    root.id = 'frog-master-widget';
    root.className = 'frog-master-widget';
    root.innerHTML = `
      <div class="frog-speech" id="frog-speech" aria-live="polite"></div>
      <div class="frog-avatar-shell" title="拖曳移動霓虹蛙掌門，點擊聽他吐槽">
        <div class="frog-aura-ring"></div>
        <svg class="frog-wulin-hat" viewBox="0 0 120 52" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="hatGrad" x1="0" y1="0" x2="120" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#1e293b"/>
              <stop offset="50%" stop-color="#0f172a"/>
              <stop offset="100%" stop-color="#1e1b4b"/>
            </linearGradient>
          </defs>
          <path d="M8 42 L60 6 L112 42 Q60 52 8 42 Z" fill="url(#hatGrad)" stroke="#22d3ee" stroke-width="2.6"/>
          <path d="M22 36 Q60 44 98 36" stroke="#facc15" stroke-width="2.2" fill="none"/>
          <circle cx="60" cy="8" r="4.5" fill="#facc15"/>
        </svg>
        <img src="./assets/frog-master.webp" alt="霓虹蛙掌門" class="frog-img" draggable="false"/>
        <div class="frog-gold-orb" title="武林金球">🟡</div>
      </div>
    `;
    document.body.appendChild(root);
    this.el = root;
    this.bubbleEl = root.querySelector('#frog-speech');

    this._bindDrag(root);
    this.say('呱！歡迎踏入《青蛙武林野球拳》！選好秘笈咱們就開打！', 'cheer', 4200);
  }

  _bindDrag(root) {
    const shell = root.querySelector('.frog-avatar-shell');
    let startX = 0;
    let startY = 0;
    let origRight = 14;
    let origBottom = 18;
    let moved = false;

    const onDown = (e) => {
      const pt = e.touches ? e.touches[0] : e;
      this.dragging = true;
      moved = false;
      startX = pt.clientX;
      startY = pt.clientY;
      const rect = root.getBoundingClientRect();
      origRight = window.innerWidth - rect.right;
      origBottom = window.innerHeight - rect.bottom;
      root.classList.add('is-dragging');
    };

    const onMove = (e) => {
      if (!this.dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      const dx = pt.clientX - startX;
      const dy = pt.clientY - startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
      const nextRight = Math.max(8, Math.min(window.innerWidth - 96, origRight - dx));
      const nextBottom = Math.max(8, Math.min(window.innerHeight - 130, origBottom - dy));
      root.style.right = `${nextRight}px`;
      root.style.bottom = `${nextBottom}px`;
    };

    const onUp = () => {
      if (!this.dragging) return;
      this.dragging = false;
      root.classList.remove('is-dragging');
      if (!moved) {
        const quips = [
          '呱哈哈！蓋一張虛招嚇嚇對手，贏了直接賺翻！',
          '小心喔，雙鬼相撞會直接炸鍋扣命的！',
          '執金球人手握陰陽大權，算準手牌再宣告！',
          '蛙掌門提醒：猜拳贏了別高興太早，金庸秘笈還沒翻呢！',
          '蛤蟆功配執金球人，一掌直接送對手回老家！呱！',
        ];
        this.say(quips[Math.floor(Math.random() * quips.length)], 'smug', 3200);
      }
    };

    shell.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    shell.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (this.el) {
      this.el.style.display = this.enabled ? '' : 'none';
    }
  }

  say(text, mood = 'cheer', duration = 3600) {
    if (!this.enabled || !this.el || !this.bubbleEl) return;
    this.bubbleEl.textContent = text;
    this.bubbleEl.classList.add('visible');
    this.el.dataset.mood = mood;
    this.el.classList.remove('frog-pop');
    void this.el.offsetWidth;
    this.el.classList.add('frog-pop');

    clearTimeout(this.hideTimer);
    if (duration > 0) {
      this.hideTimer = setTimeout(() => {
        this.bubbleEl.classList.remove('visible');
      }, duration);
    }
  }
}

export const frogMaster = new FrogMasterWidget();
