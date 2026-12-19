// 《青蛙武林野球拳》前端主控制器
// 整合：🌐 線上即時開房 (WebSocket) / 📱 同機傳遞 (Pass & Play) / 🤖 單機快打 AI
// 全 24 種金庸秘笈動態規模自選、執金球人陰陽宣告、蛙皇鬼牌後發、兩段翻牌逆轉與音效特效

import {
  SUITS,
  POLARITIES,
  FACTIONS,
  FACTION_MAP,
  MANUALS,
  MANUAL_MAP,
  MANUAL_CATEGORIES,
  FEINT_CARD,
  AI_PERSONALITIES,
  DEFAULT_CONFIG,
  getDefaultEnabledManualIds,
} from '../shared/manuals.js';
import {
  createGameState,
  updateConfig,
  addPlayer,
  removePlayer,
  setPlayerFaction,
  startGame,
  declareGoldBall,
  submitSelection,
  submitJokerChoice,
  nextRound,
  stepAIActions,
  getGoldBallHolder,
  isManualSystemActive,
} from '../shared/engine.js';
import { sound } from './sound.js';
import { fx } from './fx.js';
import { frogMaster } from './frog-master.js';
import { renderQRCodeSVG } from './qrcode.js';

// === 全域 UI 狀態 ===
const ui = {
  // 'home' | 'online_room' | 'local_game'
  screen: 'home',
  // Home tab: 'online' | 'passplay' | 'solo'
  homeTab: 'online',
  nickname: localStorage.getItem('frog_wulin_nick') || '少俠蛙',
  joinCode: '',
  playerId: localStorage.getItem('frog_wulin_pid') || `u_${Math.random().toString(36).slice(2, 10)}`,

  // 共用規則草稿（本機同機傳遞 / 單機 AI 開局使用）
  draftConfig: { ...DEFAULT_CONFIG, enabledManualIds: getDefaultEnabledManualIds(16) },
  showManualPicker: false,

  // 本機同機傳遞玩家名單
  localRoster: [
    { id: 'lp_1', name: '玩家一', isAI: false, factionId: 'shaolin' },
    { id: 'lp_2', name: '玩家二', isAI: false, factionId: 'huashan' },
  ],
  // 單機打 AI 設定
  soloAiCount: 3,
  soloFactionId: 'mingjiao',

  // 進行中的本機引擎狀態（Pass & Play 或 Solo AI）
  localModeKind: null, // 'passplay' | 'solo'
  localState: null,
  activeHumanId: null, // 目前在手機上操作的人類玩家 ID
  privacyLockedFor: null, // 若不為 null，顯示防偷看交接幕

  // 線上連線狀態
  ws: null,
  wsStatus: 'idle', // 'idle' | 'connecting' | 'connected' | 'error'
  wsError: '',
  onlineRoomCode: '',
  onlineView: null,
  lanOrigin: null,

  // 當前選牌暫存
  selectedFistUid: null,
  selectedCoverUid: 'FEINT',
  selectedJokerSuit: 'rock',
  selectedJokerPol: 'yang',

  // 兩段式翻牌播放控制
  revealPlayedRoundKey: null,
  revealStep: 0, // 1 = 亮拳初判, 2 = 秘笈逐張揭曉中, 3 = 最終戰報完成
  revealShownManuals: 0,
  revealTimers: [],

  // 圖鑑分頁
  codexTab: 'rules',
};

localStorage.setItem('frog_wulin_pid', ui.playerId);

const rootEl = document.getElementById('app-root');
const privacyEl = document.getElementById('privacy-curtain');
const codexModalEl = document.getElementById('codex-modal');
const codexBodyEl = document.getElementById('codex-body');
const topModeSubEl = document.getElementById('top-mode-sub');

// === 工具函數 ===
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

let toastTimer = null;
function showToast(msg) {
  let el = document.getElementById('emote-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'emote-toast';
    el.className = 'emote-toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 2800);
}

function clearRevealTimers() {
  for (const t of ui.revealTimers) clearTimeout(t);
  ui.revealTimers = [];
}

function getCurrentView() {
  if (ui.screen === 'online_room' && ui.onlineView) {
    return ui.onlineView;
  }
  if (ui.screen === 'local_game' && ui.localState) {
    const s = ui.localState;
    const holder = getGoldBallHolder(s);
    const viewerId = ui.activeHumanId;
    return {
      roomCode: ui.localModeKind === 'passplay' ? '同機傳遞' : '單機對戰',
      yourPlayerId: viewerId,
      phase: s.phase,
      round: s.round,
      config: s.config,
      goldBallHolderId: holder ? holder.id : null,
      goldBallPolarity: s.goldBallPolarity,
      jokerPickerId: s.jokerPickerId,
      jokerPreviewCards: s.phase === 'joker_pick' ? s.jokerPreviewCards : null,
      fistDeckCount: s.fistDeck.length,
      manualDeckCount: s.manualDeck.length,
      players: s.players.map((p) => {
        const isMe = p.id === viewerId;
        return {
          id: p.id,
          name: p.name,
          isAI: p.isAI,
          aiStyle: p.aiStyle,
          isHost: p.isHost,
          connected: true,
          factionId: p.factionId,
          hp: p.hp,
          maxHp: p.maxHp,
          tokens: p.tokens,
          eliminated: p.eliminated,
          fistCount: p.fistHand.length,
          manualCount: p.manualHand.length,
          hasSubmitted: Boolean(s.submissions[p.id]),
          fistHand: isMe ? p.fistHand : undefined,
          manualHand: isMe ? p.manualHand : undefined,
          mySelection: isMe && s.submissions[p.id] ? s.submissions[p.id] : undefined,
          stats: p.stats,
        };
      }),
      lastRoundResult: (s.phase === 'reveal' || s.phase === 'gameover') ? s.lastRoundResult : null,
      winnerIds: s.winnerIds,
      history: s.history.slice(-6),
    };
  }
  return null;
}

// === 本機 Pass & Play / Solo AI 流程推進 ===
function syncLocalTurnPointer() {
  const s = ui.localState;
  if (!s) return;

  stepAIActions(s);

  if (s.phase === 'goldball') {
    const holder = getGoldBallHolder(s);
    if (holder && !holder.isAI) {
      const changed = ui.activeHumanId !== holder.id;
      ui.activeHumanId = holder.id;
      if (ui.localModeKind === 'passplay' && changed) {
        ui.privacyLockedFor = { playerId: holder.id, name: holder.name, task: '你是本回合【🟡 執金球人】，請秘密檢視手牌並宣告陰陽令！' };
      }
    }
  } else if (s.phase === 'select') {
    const nextHuman = s.players.find((p) => !p.eliminated && !p.isAI && !s.submissions[p.id]);
    if (nextHuman) {
      const prev = ui.activeHumanId;
      ui.activeHumanId = nextHuman.id;
      ui.selectedFistUid = null;
      ui.selectedCoverUid = 'FEINT';
      if (ui.localModeKind === 'passplay' && prev !== nextHuman.id) {
        ui.privacyLockedFor = { playerId: nextHuman.id, name: nextHuman.name, task: '輪到你秘密選擇【拳牌 ＋ 金庸秘笈／虛招】！' };
      } else if (ui.localModeKind === 'passplay' && !prev) {
        ui.privacyLockedFor = { playerId: nextHuman.id, name: nextHuman.name, task: '輪到你秘密選擇【拳牌 ＋ 金庸秘笈／虛招】！' };
      }
    }
  } else if (s.phase === 'joker_pick') {
    const picker = s.players.find((p) => p.id === s.jokerPickerId);
    if (picker && !picker.isAI) {
      const changed = ui.activeHumanId !== picker.id;
      ui.activeHumanId = picker.id;
      if (ui.localModeKind === 'passplay' && changed) {
        ui.privacyLockedFor = { playerId: picker.id, name: picker.name, task: '🐸 你打出了【蛙皇鬼牌】！看清全場拳牌後發制人！' };
      }
    }
  } else if (s.phase === 'reveal' || s.phase === 'gameover') {
    ui.privacyLockedFor = null;
  }
}

function startLocalPassPlay() {
  if (ui.localRoster.length < 2) {
    showToast('至少需要 2 位武者才能開戰！');
    return;
  }
  sound.unlock();
  sound.playGoldBall(true);
  const s = createGameState(ui.draftConfig);
  ui.localRoster.forEach((p, idx) => {
    addPlayer(s, {
      id: p.id,
      name: p.name || `武者 ${idx + 1}`,
      isAI: p.isAI,
      factionId: p.factionId,
      isHost: idx === 0,
    });
  });
  startGame(s);
  ui.localState = s;
  ui.localModeKind = 'passplay';
  ui.screen = 'local_game';
  ui.activeHumanId = null;
  ui.privacyLockedFor = null;
  ui.revealPlayedRoundKey = null;
  syncLocalTurnPointer();
  frogMaster.say('📱 同機傳遞開戰！記得交接手機別偷看喔～呱！', 'cheer', 3600);
  render();
}

function startLocalSolo() {
  sound.unlock();
  sound.playGoldBall(true);
  const s = createGameState(ui.draftConfig);
  addPlayer(s, {
    id: ui.playerId,
    name: ui.nickname || '少俠蛙',
    isAI: false,
    factionId: ui.soloFactionId,
    isHost: true,
  });
  const aiNames = ['喬峰蛙', '令狐蛙', '楊過蛙', '小龍蛙', '東方蛙'];
  for (let i = 0; i < ui.soloAiCount; i++) {
    addPlayer(s, {
      id: `solo_ai_${i + 1}`,
      name: aiNames[i % aiNames.length],
      isAI: true,
      aiStyle: AI_PERSONALITIES[i % AI_PERSONALITIES.length].id,
    });
  }
  startGame(s);
  ui.localState = s;
  ui.localModeKind = 'solo';
  ui.screen = 'local_game';
  ui.activeHumanId = ui.playerId;
  ui.privacyLockedFor = null;
  ui.revealPlayedRoundKey = null;
  syncLocalTurnPointer();
  frogMaster.say(`🤖 單機演武場開啟！1 挑 ${ui.soloAiCount} 位青蛙高手，亮招吧！`, 'cheer', 3600);
  render();
}

// === 線上 WebSocket 連線 ===
function connectOnlineRoom(roomCode) {
  const code = String(roomCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (!code) {
    showToast('請輸入有效的房號！');
    return;
  }
  if (location.protocol === 'file:') {
    ui.wsStatus = 'error';
    ui.wsError = '目前以本機檔案開啟，無法建立 WebSocket 連線。請執行 `node server.mjs` 開啟多人伺服器，或切換至「同機傳遞 / 單機快打 AI」直接開玩！';
    render();
    return;
  }

  disconnectOnline(false);
  ui.onlineRoomCode = code;
  ui.wsStatus = 'connecting';
  ui.wsError = '';
  ui.revealPlayedRoundKey = null;
  ui.screen = 'online_room';
  render();

  const nick = ui.nickname || '少俠蛙';
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${proto}//${location.host}/ws?room=${encodeURIComponent(code)}&pid=${encodeURIComponent(ui.playerId)}&name=${encodeURIComponent(nick)}`;

  try {
    const ws = new WebSocket(wsUrl);
    ui.ws = ws;

    ws.addEventListener('open', () => {
      if (ui.ws !== ws) return;
      ui.wsStatus = 'connected';
      ui.screen = 'online_room';
      wsSend({ type: 'join', name: nick });
      try {
        const u = new URL(location.href);
        u.searchParams.set('room', code);
        history.replaceState(null, '', u.toString());
      } catch {}
      frogMaster.say(`🌐 已連上武林房間【${code}】！分享房號或 QR Code 揪友開戰！`, 'cheer', 4000);
      render();
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'state') {
        const prevPhase = ui.onlineView?.phase;
        ui.onlineView = msg.state;
        ui.screen = 'online_room';
        if (prevPhase !== 'select' && msg.state.phase === 'select') {
          ui.selectedFistUid = null;
          ui.selectedCoverUid = 'FEINT';
        }
        render();
        maybeTriggerRevealChoreography();
      } else if (msg.type === 'emote') {
        sound.playClick();
        showToast(`${msg.playerName}：${msg.text}`);
        frogMaster.say(`${msg.playerName} 喊話：「${msg.text}」`, 'smug', 2400);
      } else if (msg.type === 'error') {
        showToast(`⚠️ ${msg.message}`);
      }
    });

    ws.addEventListener('error', () => {
      if (ui.ws !== ws) return;
      ui.wsStatus = 'error';
      ui.screen = 'home';
      ui.wsError = '無法連線至多人伺服器（請確認已啟動 `node server.mjs` 或已部署至 Cloudflare Workers）。你也可以先切到「同機傳遞」或「單機快打 AI」！';
      render();
    });

    ws.addEventListener('close', () => {
      if (ui.ws !== ws) return;
      if (ui.screen === 'online_room') {
        showToast('⚠️ 與房間連線中斷，可重新加入房號繼續');
      }
      ui.ws = null;
    });
  } catch (err) {
    ui.wsStatus = 'error';
    ui.wsError = `連線失敗：${err.message}`;
    render();
  }
}

function wsSend(payload) {
  if (ui.ws && ui.ws.readyState === WebSocket.OPEN) {
    ui.ws.send(JSON.stringify(payload));
  }
}

function disconnectOnline(goHome = true) {
  if (ui.ws) {
    try { ui.ws.close(); } catch {}
    ui.ws = null;
  }
  ui.onlineView = null;
  ui.onlineRoomCode = '';
  ui.wsStatus = 'idle';
  clearRevealTimers();
  if (goHome) {
    ui.screen = 'home';
    const u = new URL(location.href);
    u.searchParams.delete('room');
    history.replaceState(null, '', u.toString());
    render();
  }
}

// === 統一遊戲動作分派（線上 WebSocket / 本機引擎共用） ===
function dispatchAction(type, payload = {}) {
  sound.unlock();
  if (ui.screen === 'online_room') {
    wsSend({ type, ...payload });
    return;
  }
  const s = ui.localState;
  if (!s) return;
  try {
    if (type === 'declare_goldball') {
      declareGoldBall(s, ui.activeHumanId, payload.polarity);
      sound.playGoldBall(payload.polarity === 'yang');
      syncLocalTurnPointer();
    } else if (type === 'submit_selection') {
      sound.playLock();
      submitSelection(s, ui.activeHumanId, { fistUid: payload.fistUid, coverUid: payload.coverUid });
      syncLocalTurnPointer();
    } else if (type === 'submit_joker') {
      sound.playManualBreakout(true);
      submitJokerChoice(s, ui.activeHumanId, { suit: payload.suit, polarity: payload.polarity });
      syncLocalTurnPointer();
    } else if (type === 'next_round') {
      clearRevealTimers();
      nextRound(s);
      ui.revealPlayedRoundKey = null;
      syncLocalTurnPointer();
    } else if (type === 'rematch') {
      clearRevealTimers();
      startGame(s);
      ui.revealPlayedRoundKey = null;
      ui.activeHumanId = ui.localModeKind === 'solo' ? ui.playerId : null;
      syncLocalTurnPointer();
    }
    render();
    maybeTriggerRevealChoreography();
  } catch (err) {
    showToast(`⚠️ ${err.message}`);
  }
}

// === 兩段式翻牌戲劇動畫控制器 ===
function maybeTriggerRevealChoreography() {
  const view = getCurrentView();
  if (!view || view.phase !== 'reveal' || !view.lastRoundResult) return;

  const key = `${view.roomCode}_r${view.round}`;
  if (ui.revealPlayedRoundKey === key) return;
  ui.revealPlayedRoundKey = key;

  clearRevealTimers();
  const res = view.lastRoundResult;
  const events = res.stage2.manualEvents || [];

  // Stage 1: 亮拳初判
  ui.revealStep = 1;
  ui.revealShownManuals = 0;
  render();

  if (res.stage1.doubleJokerExplosion) {
    sound.playDoubleJoker();
    fx.doubleJokerExplosion();
    frogMaster.say('💥 呱呀！！雙鬼相撞當場炸鍋啦！！', 'shock', 3400);
  } else {
    sound.playRevealFist();
    frogMaster.say('🥁 亮拳！！先看拳面勝負——但秘笈還沒翻，別高興太早！', 'cheer', 2000);
  }

  let delay = 1450;

  // Stage 2: 逐張翻開金庸秘笈專屬招式動畫
  if (events.length > 0) {
    events.forEach((ev, idx) => {
      const t = setTimeout(() => {
        ui.revealStep = 2;
        ui.revealShownManuals = idx + 1;
        sound.playManualBreakout(ev.flippedOutcome, ev.manual?.category);
        fx.playManualMoveFX(ev.manualId, ev.playerName, ev.manual, ev.flippedOutcome);
        render();
      }, delay);
      ui.revealTimers.push(t);
      delay += 2150;
    });
  } else {
    delay = 1150;
  }

  // 若有人以「🎭 虛招・空城計」贏下本回合，播專屬空城計動畫
  const feints = res.stage2.feintBonuses || [];
  if (feints.length > 0) {
    const tFeint = setTimeout(() => {
      sound.playTokenWin();
      fx.playFeintWinFX(feints.map((f) => f.playerName).join('、'));
    }, delay);
    ui.revealTimers.push(tFeint);
    delay += 1400;
  }

  // Stage 3: 最終戰報 + 愛心爆裂 / 奪令音效
  const tFinal = setTimeout(() => {
    finishRevealAnimations(res, view.yourPlayerId);
  }, delay);
  ui.revealTimers.push(tFinal);
}

function finishRevealAnimations(res, viewerId) {
  clearRevealTimers();
  ui.revealStep = 3;
  ui.revealShownManuals = (res.stage2.manualEvents || []).length;
  render();

  frogMaster.say(res.frogLine, res.frogMood || 'cheer', 4200);

  const myDelta = res.finalSummary.find((d) => d.playerId === viewerId);
  const anyKO = res.finalSummary.find((d) => d.koTriggered);
  const anyLostHp = res.finalSummary.find((d) => d.hpDelta < 0);

  if (anyKO) {
    sound.playHeartBreak(true);
    fx.heartExplode(`💥 ${anyKO.playerName} 破功爆心！`, true);
  } else if (myDelta && myDelta.hpDelta < 0) {
    sound.playHeartBreak(false);
    fx.heartExplode(`💔 扣 ${Math.abs(myDelta.hpDelta)} 條命`, false);
  } else if (anyLostHp && ui.localModeKind === 'passplay') {
    sound.playHeartBreak(false);
    fx.heartExplode(`💔 ${anyLostHp.playerName} 扣 ${Math.abs(anyLostHp.hpDelta)} 條命`, false);
  } else if (res.stage2.winners.length > 0) {
    sound.playTokenWin();
  }
}

// === UI 元件渲染：規則與秘笈規模設定器（大廳 & 房主共用） ===
function renderConfigEditor(config, canEdit) {
  const isWulin = config.gameMode === 'wulin';
  const enabledSet = new Set(config.enabledManualIds || []);
  const presets = [0, 6, 12, 18, 24];

  return `
    <div class="panel panel-glow-purple">
      <div class="section-title">
        <span>⚙️ 玩法規則與金庸秘笈規模設定</span>
        <span style="font-size:11px;color:#94a3b8;">${canEdit ? '可自由調整' : '由房主設定中'}</span>
      </div>

      <div class="config-grid">
        <div class="cfg-box">
          <div class="cfg-label"><span>玩法模式切換</span></div>
          <div class="pill-group">
            <button type="button" class="choice-pill ${isWulin ? 'active' : ''}" data-cfg-mode="wulin" ${canEdit ? '' : 'disabled'}>🔥 猜心武林（門派＋秘笈）</button>
            <button type="button" class="choice-pill ${!isWulin ? 'active' : ''}" data-cfg-mode="beginner" ${canEdit ? '' : 'disabled'}>⚔️ 初入江湖（純快打）</button>
          </div>
        </div>

        <div class="cfg-box">
          <div class="cfg-label"><span>扣命歸零規則</span><span style="color:#facc15;">預設選 A</span></div>
          <div class="pill-group">
            <button type="button" class="choice-pill ${config.koRule === 'respawn' ? 'active-gold' : ''}" data-cfg-ko="respawn" ${canEdit ? '' : 'disabled'}>A. 破功奪令復活</button>
            <button type="button" class="choice-pill ${config.koRule === 'eliminate' ? 'active' : ''}" data-cfg-ko="eliminate" ${canEdit ? '' : 'disabled'}>B. 經典淘汰制</button>
          </div>
        </div>

        <div class="cfg-box">
          <div class="cfg-label"><span>❤️ 初始命數</span><strong style="color:#fda4af;">${config.maxHp} 條命</strong></div>
          <div class="pill-group">
            ${[3, 4, 5].map((n) => `
              <button type="button" class="choice-pill ${config.maxHp === n ? 'active' : ''}" data-cfg-hp="${n}" ${canEdit ? '' : 'disabled'}>${n} 命</button>
            `).join('')}
          </div>
        </div>

        <div class="cfg-box">
          <div class="cfg-label"><span>🏅 奪冠目標武林令</span><strong style="color:#fef08a;">先拿 ${config.targetTokens} 令勝</strong></div>
          <div class="pill-group">
            ${[4, 5, 6, 8].map((n) => `
              <button type="button" class="choice-pill ${config.targetTokens === n ? 'active-gold' : ''}" data-cfg-tok="${n}" ${canEdit ? '' : 'disabled'}>${n} 令</button>
            `).join('')}
          </div>
        </div>
      </div>

      ${isWulin ? `
        <div class="manual-slider-wrap">
          <div class="cfg-label" style="margin-bottom:4px;">
            <span style="color:#e2e8f0;font-size:13px;">📜 金庸秘笈加入規模（手動自選）</span>
            <strong style="color:#22d3ee;font-size:14px;">已選 ${enabledSet.size} / 24 張</strong>
          </div>
          <input type="range" class="range-slider" id="cfg-manual-range" min="0" max="24" step="1" value="${enabledSet.size}" ${canEdit ? '' : 'disabled'} />
          <div class="pill-group" style="margin-bottom:8px;">
            ${presets.map((n) => `
              <button type="button" class="choice-pill ${enabledSet.size === n ? 'active' : ''}" data-cfg-mcount="${n}" ${canEdit ? '' : 'disabled'}>
                ${n === 0 ? '0 張（純拳）' : n === 24 ? '24 張全開' : `${n} 張`}
              </button>
            `).join('')}
            <button type="button" class="choice-pill active-gold" id="btn-toggle-manual-picker">
              ${ui.showManualPicker ? '▲ 收合逐張勾選' : '🔍 展開逐張勾選'}
            </button>
          </div>
          ${ui.showManualPicker ? `
            <div class="manual-picker-grid">
              ${MANUALS.map((m) => {
                const checked = enabledSet.has(m.id);
                return `
                  <button type="button" class="manual-toggle-chip ${checked ? 'checked' : ''}" style="--chip-color:${m.color}" data-toggle-manual="${m.id}" ${canEdit ? '' : 'disabled'} title="${esc(m.desc)}">
                    <span>${checked ? '✅' : '⬜'}</span>
                    <span>${m.emoji}</span>
                    <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;">
                      ${m.name}
                      <span class="mt-orig">${m.origin}</span>
                    </span>
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>
      ` : `
        <div style="margin-top:10px;font-size:12px;color:#94a3b8;text-align:center;">
          ⚔️ 目前為「初入江湖」快打模式（純猜拳＋執金球人陰陽＋攻擊力＋蛙皇鬼牌），隨時可切回「猜心武林」啟用 24 張金庸秘笈！
        </div>
      `}
    </div>
  `;
}

// === 主選單（首頁：三模式切換） ===
function renderHome() {
  topModeSubEl.textContent = '賽博武俠心理博弈・線上開房 ⇄ 同機傳遞';
  const tabs = [
    { id: 'online', icon: '🌐', name: '線上即時開房', sub: '2～6 人各自拿手機' },
    { id: 'passplay', icon: '📱', name: '同機傳遞對戰', sub: '免網路一機多人' },
    { id: 'solo', icon: '🤖', name: '單機快打 AI', sub: '1 秒開局練招' },
  ];

  let tabBody = '';
  if (ui.homeTab === 'online') {
    tabBody = `
      <div class="panel panel-glow-cyan">
        <div class="section-title"><span>🌐 線上多人開房（支援 QR Code 掃碼＋補 AI 電腦）</span></div>
        <div class="field-row" style="margin-bottom:10px;">
          <input id="inp-nick" class="text-input" type="text" maxlength="12" placeholder="輸入你的武林名號（例：少俠蛙）" value="${esc(ui.nickname)}" />
        </div>
        <div class="field-row">
          <button id="btn-create-room" class="btn btn-gold" style="flex:1;min-width:160px;" type="button">🏮 建立新房間</button>
          <input id="inp-join-code" class="text-input" style="max-width:150px;text-transform:uppercase;text-align:center;letter-spacing:0.15em;" maxlength="6" placeholder="輸入 4 碼房號" value="${esc(ui.joinCode)}" />
          <button id="btn-join-room" class="btn btn-primary" type="button">🚪 加入房間</button>
        </div>
        ${ui.wsStatus === 'connecting' ? '<p style="color:#22d3ee;font-size:13px;margin:10px 0 0;">⏳ 正在連線至青蛙武林房間...</p>' : ''}
        ${ui.wsError ? `<p style="color:#fda4af;font-size:12px;margin:10px 0 0;line-height:1.5;">⚠️ ${esc(ui.wsError)}</p>` : ''}
      </div>
    `;
  } else if (ui.homeTab === 'passplay') {
    tabBody = `
      <div class="panel panel-glow-cyan">
        <div class="section-title">
          <span>📱 同機傳遞武者名單（2～6 人，含防偷看交接幕）</span>
          <div style="display:flex;gap:6px;">
            <button id="btn-lp-add-human" class="btn btn-primary btn-sm" type="button" ${ui.localRoster.length >= 6 ? 'disabled' : ''}>＋ 真人玩家</button>
            <button id="btn-lp-add-ai" class="btn btn-ghost btn-sm" type="button" ${ui.localRoster.length >= 6 ? 'disabled' : ''}>＋ AI 電腦</button>
          </div>
        </div>
        <div class="roster-grid">
          ${ui.localRoster.map((p, idx) => `
            <div class="roster-card">
              <div style="display:flex;align-items:center;gap:6px;">
                <span>${p.isAI ? '🤖' : '👤'}</span>
                <input class="text-input" style="padding:6px 9px;font-size:13px;" data-lp-name="${idx}" value="${esc(p.name)}" maxlength="12" />
                ${ui.localRoster.length > 2 ? `<button class="icon-pill" style="padding:4px 8px;" data-lp-del="${idx}" type="button">✕</button>` : ''}
              </div>
              <select class="faction-select" data-lp-faction="${idx}">
                ${FACTIONS.map((f) => `<option value="${f.id}" ${p.factionId === f.id ? 'selected' : ''}>${f.emoji} ${f.name}（${f.skillName}）</option>`).join('')}
              </select>
            </div>
          `).join('')}
        </div>
        <div style="margin-top:14px;">
          <button id="btn-start-passplay" class="btn btn-gold btn-lg" type="button">⚔️ 開始同機傳遞對決！</button>
        </div>
      </div>
      ${renderConfigEditor(ui.draftConfig, true)}
    `;
  } else {
    tabBody = `
      <div class="panel panel-glow-gold">
        <div class="section-title"><span>🤖 單機演武場（立刻開打金庸秘笈心理戰）</span></div>
        <div class="config-grid">
          <div class="cfg-box">
            <div class="cfg-label"><span>你的武林名號</span></div>
            <input id="inp-solo-nick" class="text-input" style="width:100%;" maxlength="12" value="${esc(ui.nickname)}" />
          </div>
          <div class="cfg-box">
            <div class="cfg-label"><span>選擇你的門派</span></div>
            <select id="sel-solo-faction" class="faction-select" style="padding:10px;">
              ${FACTIONS.map((f) => `<option value="${f.id}" ${ui.soloFactionId === f.id ? 'selected' : ''}>${f.emoji} ${f.name} — ${f.skillName}</option>`).join('')}
            </select>
          </div>
          <div class="cfg-box">
            <div class="cfg-label"><span>AI 對手人數</span><strong style="color:#22d3ee;">共 ${ui.soloAiCount + 1} 人混戰</strong></div>
            <div class="pill-group">
              ${[1, 2, 3, 4, 5].map((n) => `
                <button type="button" class="choice-pill ${ui.soloAiCount === n ? 'active' : ''}" data-solo-ai="${n}">${n} 位 AI</button>
              `).join('')}
            </div>
          </div>
        </div>
        <div style="margin-top:14px;">
          <button id="btn-start-solo" class="btn btn-pink btn-lg" type="button">🔥 馬上開戰！</button>
        </div>
      </div>
      ${renderConfigEditor(ui.draftConfig, true)}
    `;
  }

  rootEl.innerHTML = `
    <section class="hero-banner">
      <div class="hero-badge">🐸 賽博武俠 × 24 種金庸絕學 × 執金球人陰陽對決</div>
      <h1 class="hero-heading">青蛙武林野球拳</h1>
      <p class="hero-desc">猜拳贏了別高興太早！暗蓋「拳牌 ＋ 金庸秘笈／虛招」，兩段式翻牌隨時大逆轉，破功奪令原地復活絕不冷場！</p>
      <div class="mode-tabs">
        ${tabs.map((t) => `
          <button type="button" class="mode-tab ${ui.homeTab === t.id ? 'active' : ''}" data-home-tab="${t.id}">
            <span class="mt-icon">${t.icon}</span>
            <span class="mt-name">${t.name}</span>
            <span class="mt-sub">${t.sub}</span>
          </button>
        `).join('')}
      </div>
    </section>
    ${tabBody}
  `;
}

// === 線上房間等待大廳 ===
function getShareBaseOrigin() {
  const isLocal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  if (isLocal && ui.lanOrigin) return ui.lanOrigin;
  return location.origin;
}

function renderOnlineLobby(view) {
  topModeSubEl.textContent = `🌐 線上房號：${view.roomCode}（${view.players.length}/6 人）`;
  const me = view.players.find((p) => p.id === view.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const baseOrigin = getShareBaseOrigin();
  const shareUrl = `${baseOrigin}${location.pathname}?room=${encodeURIComponent(view.roomCode)}`;
  const qrSvg = renderQRCodeSVG(shareUrl, 138);

  rootEl.innerHTML = `
    <div class="panel panel-glow-cyan">
      <div class="room-invite-box">
        <div class="qr-frame">${qrSvg || '<div style="width:138px;height:138px;display:grid;place-items:center;color:#0f172a;font-weight:900;font-size:12px;text-align:center;">請直接分享房號<br/>' + esc(view.roomCode) + '</div>'}</div>
        <div style="flex:1;min-width:190px;">
          <div style="font-size:12px;color:#94a3b8;font-weight:800;">🏮 房號（手機掃描 QR Code 或輸入房號加入）</div>
          <div class="room-code-big">${esc(view.roomCode)}</div>
          <div style="font-size:11px;color:#22d3ee;word-break:break-all;margin-top:4px;">${esc(shareUrl)}</div>
          <div class="field-row" style="margin-top:8px;">
            <button id="btn-copy-link" class="btn btn-primary btn-sm" type="button">📋 複製邀請連結</button>
            <button id="btn-leave-room" class="btn btn-ghost btn-sm" type="button">← 離開房間</button>
          </div>
        </div>
      </div>

      <div class="section-title">
        <span>🥋 已入座武者（${view.players.length} / 6）</span>
        ${isHost ? `<button id="btn-online-add-ai" class="btn btn-ghost btn-sm" type="button" ${view.players.length >= 6 ? 'disabled' : ''}>＋ 加入 AI 補位</button>` : ''}
      </div>

      <div class="roster-grid">
        ${view.players.map((p) => {
          const isMe = p.id === view.yourPlayerId;
          const fac = FACTION_MAP[p.factionId] || FACTIONS[0];
          return `
            <div class="roster-card ${isMe ? 'is-me' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                <strong style="font-size:13px;">${p.isAI ? '🤖' : (p.isHost ? '👑' : '👤')} ${esc(p.name)} ${isMe ? '(你)' : ''}</strong>
                ${isHost && !isMe ? `<button class="icon-pill" style="padding:2px 7px;font-size:11px;" data-online-kick="${esc(p.id)}" type="button">踢除</button>` : ''}
              </div>
              ${isMe ? `
                <select class="faction-select" id="sel-online-faction">
                  ${FACTIONS.map((f) => `<option value="${f.id}" ${p.factionId === f.id ? 'selected' : ''}>${f.emoji} ${f.name}（${f.skillName}）</option>`).join('')}
                </select>
              ` : `
                <div style="font-size:11px;color:#cbd5e1;">${fac.emoji} ${fac.name}・${fac.skillName}</div>
              `}
              <div style="font-size:10px;color:${p.connected ? '#34d399' : '#f43f5e'};">${p.isAI ? 'AI 武者就緒' : (p.connected ? '● 線上已連線' : '○ 斷線中')}</div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="margin-top:14px;">
        ${isHost ? `
          <button id="btn-online-start" class="btn btn-gold btn-lg" type="button" ${view.players.length < 2 ? 'disabled' : ''}>
            ${view.players.length < 2 ? '至少需要 2 人（可點上方「＋ 加入 AI 補位」）' : '🔥 號令群雄・立刻開戰！'}
          </button>
        ` : `
          <div style="text-align:center;color:#fef08a;font-size:13px;font-weight:800;padding:10px;">⏳ 等待房主調整規則並按下開戰...</div>
        `}
      </div>
    </div>

    ${renderConfigEditor(view.config, isHost)}
  `;
}

// === 戰鬥擂台 (goldball / select / joker_pick / reveal / gameover) ===
function renderArena(view) {
  const modeLabel = view.config.gameMode === 'wulin'
    ? `猜心武林（${view.config.enabledManualIds.length}秘笈）`
    : '初入江湖（快打）';
  topModeSubEl.textContent = `${view.roomCode}・第 ${view.round} 回合・${modeLabel}`;

  const me = view.players.find((p) => p.id === view.yourPlayerId);
  const holder = view.players.find((p) => p.id === view.goldBallHolderId);
  const isWulin = view.config.gameMode === 'wulin';
  const manualsActive = isWulin && view.config.enabledManualIds.length > 0;

  // 頂部武林群雄計分列
  const hudHtml = `
    <div class="arena-header">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
        <span class="round-pill">⚔️ 第 ${view.round} 回合</span>
        <span class="polarity-banner ${view.goldBallPolarity === 'yang' ? 'is-yang' : (view.goldBallPolarity === 'yin' ? 'is-yin' : '')}">
          🟡 執金球人：${esc(holder?.name || '')}
          ${view.goldBallPolarity ? `｜${POLARITIES[view.goldBallPolarity].emoji} ${POLARITIES[view.goldBallPolarity].name}勝` : '｜宣告陰陽中'}
        </span>
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        <span style="font-size:11px;color:#94a3b8;">目標 ${view.config.targetTokens} 令</span>
        <button id="btn-exit-game" class="icon-pill" type="button">🏠 退出</button>
      </div>
    </div>

    <div class="players-strip">
      ${view.players.map((p) => {
        const isGB = p.id === view.goldBallHolderId;
        const isMe = p.id === view.yourPlayerId;
        const fac = FACTION_MAP[p.factionId];
        const hearts = '❤️'.repeat(Math.max(0, p.hp)) + '🖤'.repeat(Math.max(0, p.maxHp - p.hp));
        return `
          <div class="p-hud ${isGB ? 'is-goldball' : ''} ${isMe ? 'is-me' : ''} ${p.eliminated ? 'is-eliminated' : ''}">
            ${view.phase === 'select' && p.hasSubmitted ? '<span class="lock-tag">✅ 已鎖定</span>' : ''}
            <div class="p-hud-top">
              <span>${isGB ? '🟡 ' : ''}${p.isAI ? '🤖' : ''}${esc(p.name)}${isMe ? ' ★' : ''}</span>
              <span class="token-badge">🏅 ${p.tokens}/${view.config.targetTokens}</span>
            </div>
            ${isWulin && fac ? `<div class="p-hud-faction">${fac.emoji} ${fac.name}（秘笈 ${p.manualCount}）</div>` : `<div class="p-hud-faction">手牌 ${p.fistCount} 張</div>`}
            <div class="p-hud-bars">
              <span class="hp-hearts">${hearts}</span>
              <span style="font-size:10px;color:#94a3b8;">${p.eliminated ? '已退場' : `${p.hp}/${p.maxHp}命`}</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  let stageHtml = '';

  // 階段 1：執金球人宣告陰陽令
  if (view.phase === 'goldball') {
    const amHolder = view.goldBallHolderId === view.yourPlayerId;
    const myHand = me?.fistHand || [];
    const yangCnt = myHand.filter((c) => !c.isJoker && c.polarity === 'yang').length;
    const yinCnt = myHand.filter((c) => !c.isJoker && c.polarity === 'yin').length;

    stageHtml = `
      <div class="panel panel-glow-gold goldball-stage">
        <div class="gold-orb-hero">🟡</div>
        <h2 style="margin:0;font-size:20px;color:#fef08a;">執金球人宣告陰陽令！</h2>
        <p style="margin:8px auto 0;max-width:460px;font-size:13px;color:#cbd5e1;line-height:1.55;">
          當場上出現<strong>三拳齊出</strong>或<strong>全員同拳</strong>時，將由本回合執金球人宣告的「陰／陽」決定誰勝出！
        </p>
        ${amHolder ? `
          <div style="margin-top:10px;font-size:12px;color:#22d3ee;font-weight:800;">
            💡 你的手牌參考：☀️ 陽牌 ${yangCnt} 張 ／ 🌑 陰牌 ${yinCnt} 張
          </div>
          <div class="polarity-btn-grid">
            <button type="button" class="pol-btn pol-btn-yang" data-declare-pol="yang">
              <div style="font-size:32px;">☀️</div>
              <div style="font-size:17px;font-weight:900;margin-top:4px;">宣告【陽・白勝】</div>
              <div style="font-size:11px;opacity:0.8;margin-top:2px;">平局時白底陽牌制霸</div>
            </button>
            <button type="button" class="pol-btn pol-btn-yin" data-declare-pol="yin">
              <div style="font-size:32px;">🌑</div>
              <div style="font-size:17px;font-weight:900;margin-top:4px;">宣告【陰・黑勝】</div>
              <div style="font-size:11px;opacity:0.8;margin-top:2px;">平局時黑底陰牌制霸</div>
            </button>
          </div>
        ` : `
          <div style="margin-top:18px;font-size:14px;font-weight:900;color:#22d3ee;">
            ⏳ 等待執金球人【${esc(holder?.name || '')}】宣告本回合陰陽令...
          </div>
        `}
      </div>
    `;
  }

  // 階段 2：雙牌暗置選招階段
  else if (view.phase === 'select') {
    if (!me || me.eliminated) {
      stageHtml = `
        <div class="panel" style="text-align:center;padding:24px;">
          <h3 style="margin:0;color:#94a3b8;">👀 你目前已退場觀戰</h3>
          <p style="font-size:13px;color:#64748b;">等待場上存活武者鎖定出招...</p>
        </div>
      `;
    } else if (me.hasSubmitted) {
      const waitingNames = view.players.filter((p) => !p.eliminated && !p.hasSubmitted).map((p) => p.name);
      stageHtml = `
        <div class="panel panel-glow-cyan" style="text-align:center;padding:26px 14px;">
          <div style="font-size:44px;margin-bottom:6px;">🔒</div>
          <h2 style="margin:0;color:#34d399;">出招已鎖定！靜待群雄亮招</h2>
          <p style="font-size:13px;color:#cbd5e1;margin:8px 0 0;">尚在思考：${esc(waitingNames.join('、') || '即將翻牌...')}</p>
        </div>
      `;
    } else {
      const hand = me.fistHand || [];
      const manuals = me.manualHand || [];
      const canLock = Boolean(ui.selectedFistUid);
      const myFac = FACTION_MAP[me.factionId];

      stageHtml = `
        <div class="panel panel-glow-cyan">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:4px;">
            <strong style="font-size:15px;color:#fef08a;">🥋 ${esc(me.name)} — 秘密暗置出招</strong>
            ${isWulin && myFac ? `<span style="font-size:11px;color:#22d3ee;">${myFac.emoji} ${myFac.skillName}：${myFac.desc}</span>` : ''}
          </div>

          <div class="hand-label">
            <span>① 選擇一張拳牌（必選）</span>
            <span style="color:#facc15;">🐸 鬼牌可後發制人，但雙鬼會炸鍋！</span>
          </div>
          <div class="fist-hand-grid">
            ${hand.map((c) => {
              const sInfo = SUITS[c.suit];
              const pInfo = POLARITIES[c.polarity];
              const sel = ui.selectedFistUid === c.uid;
              return `
                <button type="button" class="fist-card ${c.isJoker ? 'is-joker' : (c.polarity === 'yang' ? 'pol-yang' : 'pol-yin')} ${sel ? 'selected' : ''}" data-pick-fist="${esc(c.uid)}">
                  <div class="fc-top">
                    <span>${c.isJoker ? '👑' : pInfo.emoji}</span>
                    <span>${c.isJoker ? '鬼牌' : pInfo.name}</span>
                  </div>
                  <div class="fc-emoji">${sInfo.emoji}</div>
                  <div class="fc-name">${sInfo.name}</div>
                  <div class="fc-pwr">⚔️ ${c.isJoker ? '後發4' : `${c.power} 攻`}</div>
                </button>
              `;
            }).join('')}
          </div>

          ${manualsActive ? `
            <div class="hand-label" style="margin-top:16px;">
              <span>② 暗蓋一張覆蓋牌（金庸秘笈 或 虛招）</span>
              <span style="color:#c084fc;">對手看不出你蓋真招還是虛招！</span>
            </div>
            <div class="manual-hand-grid">
              <button type="button" class="manual-card is-feint ${ui.selectedCoverUid === 'FEINT' ? 'selected' : ''}" data-pick-cover="FEINT">
                <div class="mc-head"><span>${FEINT_CARD.emoji} ${FEINT_CARD.name}</span><span style="font-size:10px;color:#34d399;">不耗牌</span></div>
                <div class="mc-origin">省牌演戲・空城計獎勵</div>
                <div class="mc-desc">${FEINT_CARD.shortDesc}</div>
              </button>
              ${manuals.map((m) => {
                const def = MANUAL_MAP[m.manualId];
                const cat = MANUAL_CATEGORIES[def.category];
                const sel = ui.selectedCoverUid === m.uid;
                return `
                  <button type="button" class="manual-card ${sel ? 'selected' : ''}" style="--mc-color:${def.color};border-color:${sel ? '#facc15' : def.color + '66'};" data-pick-cover="${esc(m.uid)}">
                    <div class="mc-head"><span>${def.emoji} ${def.name}</span><span style="font-size:10px;color:${cat.color};">${cat.name}</span></div>
                    <div class="mc-origin">${def.origin}</div>
                    <div class="mc-desc">${def.shortDesc}</div>
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}

          <div style="margin-top:16px;">
            <button id="btn-lock-selection" class="btn btn-gold btn-lg" type="button" ${canLock ? '' : 'disabled'}>
              ${canLock ? '⚔️ 鎖定出招・蓋牌待機！' : '請先點選一張上方拳牌'}
            </button>
          </div>
        </div>
      `;
    }
  }

  // 階段 2.5：單一蛙皇鬼牌後發選拳
  else if (view.phase === 'joker_pick') {
    const picker = view.players.find((p) => p.id === view.jokerPickerId);
    const amPicker = view.jokerPickerId === view.yourPlayerId;
    const preview = view.jokerPreviewCards || {};

    stageHtml = `
      <div class="panel panel-glow-purple">
        <div class="reveal-banner" style="border-color:#a855f7;">
          <div class="reveal-stage-tag" style="color:#c084fc;">🐸 蛙皇鬼牌・後發制人時刻！</div>
          <div class="reveal-reason">${esc(picker?.name || '')} 看穿全場普通拳牌，正在決定最終變招！</div>
        </div>

        <div class="reveal-cards-grid" style="margin-bottom:14px;">
          ${view.players.filter((p) => !p.eliminated).map((p) => {
            const c = preview[p.id];
            if (!c) return '';
            const sInfo = SUITS[c.suit];
            const pInfo = POLARITIES[c.polarity];
            return `
              <div class="reveal-slot" style="${c.isJoker ? 'border-color:#a855f7;box-shadow:0 0 22px rgba(168,85,247,0.45);' : ''}">
                <div style="font-size:12px;font-weight:900;margin-bottom:6px;">${esc(p.name)}</div>
                <div style="font-size:34px;">${sInfo.emoji}</div>
                <div style="font-size:13px;font-weight:900;margin-top:2px;">${c.isJoker ? '👑 蛙皇鬼牌（後發中）' : `${pInfo.emoji} ${sInfo.name}（${c.power}攻）`}</div>
              </div>
            `;
          }).join('')}
        </div>

        ${amPicker ? `
          <div class="cfg-box" style="border-color:#facc15;">
            <div class="cfg-label"><span style="color:#fef08a;">請選擇鬼牌要化身的拳種與陰陽（固定 4 攻）：</span></div>
            <div class="pill-group" style="margin-bottom:10px;">
              ${['scissors', 'rock', 'paper'].map((s) => `
                <button type="button" class="choice-pill ${ui.selectedJokerSuit === s ? 'active-gold' : ''}" data-jk-suit="${s}">
                  ${SUITS[s].emoji} 化身${SUITS[s].name}
                </button>
              `).join('')}
            </div>
            <div class="pill-group" style="margin-bottom:12px;">
              ${['yang', 'yin'].map((pol) => `
                <button type="button" class="choice-pill ${ui.selectedJokerPol === pol ? 'active' : ''}" data-jk-pol="${pol}">
                  ${POLARITIES[pol].emoji} ${POLARITIES[pol].label}
                </button>
              `).join('')}
            </div>
            <button id="btn-confirm-joker" class="btn btn-pink btn-lg" type="button">🐸 確認變招・引爆對決！</button>
          </div>
        ` : `
          <div style="text-align:center;color:#c084fc;font-weight:800;font-size:13px;">⏳ 等待 ${esc(picker?.name || '')} 選擇鬼牌招式...</div>
        `}
      </div>
    `;
  }

  // 階段 3：兩段式翻牌與戰報結算
  else if (view.phase === 'reveal' && view.lastRoundResult) {
    const res = view.lastRoundResult;
    const isStage1Only = ui.revealStep <= 1;
    const cardsToShow = isStage1Only ? res.stage1.cards : res.stage2.cards;
    const winnersSet = new Set(isStage1Only ? res.stage1.winners : res.stage2.winners);
    const losersSet = new Set(isStage1Only ? res.stage1.losers : res.stage2.losers);
    const visibleEvents = (res.stage2.manualEvents || []).slice(0, ui.revealShownManuals);

    stageHtml = `
      <div class="panel panel-glow-gold">
        <div class="reveal-banner">
          <div class="reveal-stage-tag">
            ${isStage1Only ? '⚡ 第一段翻牌：亮拳初判（秘笈尚未掀開！）' : (ui.revealStep === 2 ? '🔥 第二段翻牌：金庸武學秘笈破框逆轉中！' : '🏆 回合最終結算')}
          </div>
          <div class="reveal-reason">
            ${esc(isStage1Only ? res.stage1.reason : res.stage2.reason)}
            ${!isStage1Only && res.effectivePolarity !== res.stage1.goldBallPolarity ? `（陰陽已翻轉為 ${POLARITIES[res.effectivePolarity].emoji}${POLARITIES[res.effectivePolarity].name}）` : ''}
          </div>
        </div>

        <div class="reveal-cards-grid">
          ${cardsToShow.map((c) => {
            const sInfo = SUITS[c.suit] || SUITS.joker;
            const pInfo = POLARITIES[c.polarity] || POLARITIES.yang;
            const isW = winnersSet.has(c.playerId);
            const isL = losersSet.has(c.playerId);
            const delta = res.finalSummary.find((d) => d.playerId === c.playerId);
            const fullCard = res.stage2.cards.find((x) => x.playerId === c.playerId);

            let coverHtml = '';
            if (manualsActive && fullCard) {
              if (isStage1Only) {
                coverHtml = `<div class="rs-cover-box is-hidden">🎴 暗蓋牌（待揭曉...）</div>`;
              } else if (fullCard.manual) {
                coverHtml = `
                  <div class="rs-cover-box is-revealed-manual ${fullCard.sealed ? 'is-sealed' : ''}" style="border-color:${fullCard.manual.color};">
                    ${fullCard.manual.emoji} ${fullCard.manual.name}
                    ${fullCard.sealed ? '<div style="font-size:10px;color:#a3e635;">（已被化功封印）</div>' : ''}
                  </div>
                `;
              } else {
                coverHtml = `<div class="rs-cover-box" style="color:#94a3b8;">🎭 虛招・空城計${isW ? ' ✨大成！' : ''}</div>`;
              }
            }

            return `
              <div class="reveal-slot ${isW ? 'is-winner' : (isL ? 'is-loser' : '')}">
                <div class="rs-outcome-pill ${isW ? 'win' : (isL ? 'lose' : 'draw')}">
                  ${isW ? (isStage1Only ? '暫定勝出 👑' : '最終勝出 🏅') : (isL ? (isStage1Only ? '暫定落敗 💀' : '落敗 💔') : '平手 ⚖️')}
                </div>
                <div style="font-size:13px;font-weight:900;">${esc(c.playerName)}</div>
                <div style="font-size:36px;margin:4px 0;">${c.disqualified ? '💥' : sInfo.emoji}</div>
                <div style="font-size:12px;font-weight:900;">
                  ${c.disqualified ? '雙鬼爆破失效' : `${pInfo.emoji} ${sInfo.name}・⚔️ ${c.power} 攻`}
                  ${c.isJoker && !c.disqualified ? ' <span style="color:#c084fc;">(鬼牌)</span>' : ''}
                </div>
                ${coverHtml}
                ${ui.revealStep >= 3 && delta ? `
                  <div style="margin-top:8px;font-size:11px;font-weight:900;display:flex;justify-content:center;gap:6px;flex-wrap:wrap;">
                    ${delta.hpDelta !== 0 ? `<span style="color:${delta.hpDelta > 0 ? '#34d399' : '#fda4af'};">❤️ ${delta.hpDelta > 0 ? `+${delta.hpDelta}` : delta.hpDelta}</span>` : ''}
                    ${delta.tokenDelta !== 0 ? `<span style="color:${delta.tokenDelta > 0 ? '#fef08a' : '#fb7185'};">🏅 ${delta.tokenDelta > 0 ? `+${delta.tokenDelta}` : delta.tokenDelta}</span>` : ''}
                    ${delta.koTriggered ? `<span style="color:#facc15;">💥 破功！</span>` : ''}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>

        ${visibleEvents.length > 0 ? `
          <div class="event-log-box">
            <div style="font-size:11px;font-weight:900;color:#22d3ee;">📜 金庸秘笈發動紀錄</div>
            ${visibleEvents.map((ev) => `
              <div class="event-log-item ${ev.flippedOutcome ? 'is-rev' : ''}">
                <strong>${ev.manual.emoji} ${esc(ev.playerName)}【${ev.manual.name}】</strong>：${esc(ev.effectLog)}
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${ui.revealStep >= 3 ? `
          <div class="event-log-box">
            <div style="font-size:11px;font-weight:900;color:#fef08a;">📊 本回合戰報明細</div>
            ${res.finalSummary.map((d) => `
              <div class="event-log-item">
                <strong>${esc(d.playerName)}</strong>：${esc(d.reasons.join(' ｜ ') || '安然無恙')}
              </div>
            `).join('')}
          </div>
          <div style="margin-top:14px;">
            <button id="btn-next-round" class="btn btn-gold btn-lg" type="button">
              ${res.gameEnded ? '🏆 揭曉青蛙武林盟主！' : '🔥 進入下一回合（交接金球）'}
            </button>
          </div>
        ` : `
          <div style="margin-top:12px;text-align:center;">
            <button id="btn-skip-reveal" class="btn btn-ghost btn-sm" type="button">⏩ 跳過動畫直接看最終戰報</button>
          </div>
        `}
      </div>
    `;
  }

  // 階段 4：武林盟主封王結算
  else if (view.phase === 'gameover') {
    const winners = view.players.filter((p) => view.winnerIds.includes(p.id));
    const sorted = [...view.players].sort((a, b) => b.tokens - a.tokens || b.hp - a.hp);
    const isHost = ui.screen === 'local_game' || Boolean(me?.isHost);

    setTimeout(() => {
      sound.playVictory();
      fx.victoryConfetti();
    }, 80);

    stageHtml = `
      <div class="panel panel-glow-gold" style="text-align:center;padding:24px 16px;">
        <img src="./assets/frog-master.webp?v=8" alt="青蛙武林盟主" style="width:128px;height:128px;object-fit:contain;margin:0 auto 6px;display:block;filter:drop-shadow(0 0 22px rgba(250,204,21,0.7));" />
        <div style="font-size:12px;color:#22d3ee;font-weight:900;letter-spacing:0.1em;">青蛙武林盟主登基</div>
        <h2 style="margin:6px 0;font-size:28px;color:#fef08a;">${esc(winners.map((w) => w.name).join(' ＆ '))} 稱霸武林！</h2>
        <p style="font-size:13px;color:#cbd5e1;margin:0 0 16px;">歷經 ${view.round} 回合爾虞我詐的金庸秘笈對決，榮登江湖之巔！</p>

        <div class="event-log-box" style="text-align:left;margin-bottom:16px;">
          <div style="font-size:12px;font-weight:900;color:#fef08a;">🏅 英雄戰績榜</div>
          ${sorted.map((p, idx) => `
            <div class="event-log-item ${idx === 0 ? 'is-rev' : ''}" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
              <strong>#${idx + 1} ${esc(p.name)}（🏅 ${p.tokens} 令・❤️ ${p.hp} 命）</strong>
              <span style="color:#94a3b8;font-size:11px;">勝 ${p.stats.wins}｜逆轉 ${p.stats.reversals}｜空城計 ${p.stats.feintWins}｜破功奪令 ${p.stats.koDeals}</span>
            </div>
          `).join('')}
        </div>

        <div class="field-row" style="justify-content:center;">
          ${isHost ? `<button id="btn-rematch" class="btn btn-gold" type="button">🔄 原班人馬再戰一局</button>` : ''}
          ${ui.screen === 'online_room' && isHost ? `<button id="btn-back-lobby" class="btn btn-primary" type="button">⚙️ 回房間調整秘笈</button>` : ''}
          <button id="btn-exit-game" class="btn btn-ghost" type="button">🏠 回到主選單</button>
        </div>
      </div>
    `;
  }

  // 線上快速喊話表情列
  const emoteHtml = ui.screen === 'online_room' && view.phase !== 'gameover' ? `
    <div class="emote-bar">
      ${['🐸 呱！亮招吧', '🎭 放心只是虛招', '🔥 藏好大招了', '😱 別斗轉星移啊', '🍺 破功喝一杯'].map((txt) => `
        <button type="button" class="icon-pill" data-send-emote="${esc(txt)}">${txt}</button>
      `).join('')}
    </div>
  ` : '';

  rootEl.innerHTML = hudHtml + stageHtml + emoteHtml;
}

// === 同機傳遞防偷看交接幕 ===
function renderPrivacyCurtain() {
  if (!ui.privacyLockedFor) {
    privacyEl.classList.add('hidden');
    return;
  }
  privacyEl.classList.remove('hidden');
  privacyEl.innerHTML = `
    <img src="./assets/card-back.svg" alt="暗牌背面" class="privacy-card-back" />
    <div style="font-size:12px;color:#22d3ee;font-weight:900;letter-spacing:0.12em;">同機傳遞・防偷看保護</div>
    <h2 style="margin:8px 0;font-size:26px;color:#fef08a;">請將手機交給【${esc(ui.privacyLockedFor.name)}】</h2>
    <p style="max-width:360px;font-size:14px;color:#cbd5e1;line-height:1.5;margin:0 0 22px;">${esc(ui.privacyLockedFor.task)}</p>
    <button id="btn-unlock-privacy" class="btn btn-gold" style="padding:14px 32px;font-size:16px;" type="button">🔓 我是 ${esc(ui.privacyLockedFor.name)}，解鎖手牌！</button>
  `;
}

// === 規則說明與 24 種金庸秘笈全圖鑑 ===
function renderCodexModal() {
  const tabs = [
    { id: 'rules', label: '📖 規則總覽' },
    { id: 'factions', label: '🏛️ 6 大門派' },
    { id: 'all', label: '📜 全部 24 秘笈' },
    { id: 'reverse', label: '⚡ 逆轉變招' },
    { id: 'defense', label: '🛡️ 護體反制' },
    { id: 'attack', label: '🗡️ 暴擊奪令' },
    { id: 'trick', label: '🎭 詭計干擾' },
  ];

  let content = '';
  if (ui.codexTab === 'rules') {
    content = `
      <div class="event-log-box" style="margin-top:10px;">
        <div class="event-log-item is-rev"><strong>🟡 執金球人：</strong>每回合順時針輪流擔任！開局先宣告本回合【☀️ 陽勝（白）】或【🌑 陰勝（黑）】，決定平局時的陰陽歸屬。</div>
        <div class="event-log-item"><strong>✌️ 4 階勝負判定：</strong>① 剪刀石頭布剋制 → ② 三拳齊出或全員同拳比「執金球人陰陽令」→ ③ 陰陽相同比「攻擊力 1～5」→ ④ 全同則平手。</div>
        <div class="event-log-item"><strong>🐸 蛙皇鬼牌：</strong>單人出鬼牌可看清全場拳牌後<strong>後發制人</strong>任選拳種與陰陽；但若 <strong>2 人以上同時出鬼牌</strong>，直接觸發「💥 雙鬼相撞爆破」雙雙失效並反噬扣 1 命！</div>
        <div class="event-log-item is-rev"><strong>🎭 雙牌暗置與空城計：</strong>猜心武林模式每回合暗蓋「拳牌 ＋ 真秘笈或虛招」。若蓋<strong>虛招</strong>照樣贏，觸發【空城計大成】：額外 +1 武林令並補抽 1 秘笈！</div>
        <div class="event-log-item"><strong>💔 扣命與破功奪令（選 A 預設）：</strong>落敗扣 1 命（愛心膨脹爆炸）；命歸零時觸發<strong>破功爆心</strong>，交出 1 枚武林令給擊倒者並立刻以 2 命原地復活復仇，全員玩到底不冷場！先搶滿目標武林令者登基盟主！</div>
      </div>
    `;
  } else if (ui.codexTab === 'factions') {
    content = `
      <div class="codex-grid">
        ${FACTIONS.map((f) => `
          <div class="codex-card" style="border-color:${f.accent}66;">
            <div style="font-size:15px;font-weight:900;color:${f.accent};">${f.emoji} ${f.name}</div>
            <div style="font-size:12px;color:#fef08a;font-weight:800;margin-top:3px;">門派絕技：${f.skillName}</div>
            <div style="font-size:12px;color:#cbd5e1;margin-top:6px;line-height:1.45;">${f.desc}</div>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    const list = ui.codexTab === 'all' ? MANUALS : MANUALS.filter((m) => m.category === ui.codexTab);
    content = `
      <div class="codex-grid">
        ${list.map((m) => {
          const cat = MANUAL_CATEGORIES[m.category];
          return `
            <div class="codex-card" style="border-color:${m.color}66;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:14px;color:#fff;">${m.emoji} ${m.name}</strong>
                <span style="font-size:10px;color:${cat.color};font-weight:900;">${cat.emoji} ${cat.name}</span>
              </div>
              <div style="font-size:11px;color:#facc15;margin-top:2px;">${m.origin}</div>
              <div style="font-size:11px;color:#94a3b8;font-style:italic;margin-top:4px;">${m.quote}</div>
              <div style="font-size:12px;color:#e2e8f0;margin-top:6px;line-height:1.45;">${m.desc}</div>
              <button type="button" class="icon-pill" style="margin-top:8px;width:100%;justify-content:center;border-color:${m.color}88;color:#fef08a;" data-preview-manual="${m.id}">🎬 預覽招式動畫</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  codexBodyEl.innerHTML = `
    <div class="pill-group">
      ${tabs.map((t) => `
        <button type="button" class="choice-pill ${ui.codexTab === t.id ? 'active-gold' : ''}" data-codex-tab="${t.id}">${t.label}</button>
      `).join('')}
    </div>
    ${content}
  `;
}

// 依目前遊戲階段自動切換賽博武俠動態配樂（江湖大廳 / 擂台決戰 / 賽點翻牌高潮）
function syncBgmMood() {
  if (ui.screen === 'home') {
    sound.setBgmTheme('lobby');
    return;
  }
  const view = getCurrentView();
  if (!view || view.phase === 'lobby' || view.phase === 'gameover') {
    sound.setBgmTheme('lobby');
    return;
  }
  const matchPoint = (view.players || []).some(
    (p) => !p.eliminated && p.tokens >= (view.config?.targetTokens || 5) - 1
  );
  if (view.phase === 'reveal' || view.phase === 'joker_pick' || matchPoint) {
    sound.setBgmTheme('climax');
  } else {
    sound.setBgmTheme('battle');
  }
}

// === 主渲染入口 ===
function render() {
  if (ui.screen === 'home') {
    renderHome();
  } else if (ui.screen === 'online_room' && !ui.onlineView) {
    rootEl.innerHTML = `
      <div class="panel panel-glow-cyan" style="text-align:center;padding:34px 16px;">
        <div style="font-size:40px;margin-bottom:8px;">🏮</div>
        <h2 style="margin:0;color:#fef08a;">正在進入武林房間【${esc(ui.onlineRoomCode)}】...</h2>
        <p style="font-size:13px;color:#94a3b8;margin:8px 0 16px;">正在同步大廳座位與金庸秘笈設定</p>
        <button id="btn-leave-room" class="btn btn-ghost btn-sm" type="button">← 取消返回</button>
      </div>
    `;
  } else {
    const view = getCurrentView();
    if (!view) {
      ui.screen = 'home';
      renderHome();
    } else if (view.phase === 'lobby') {
      renderOnlineLobby(view);
    } else {
      renderArena(view);
    }
  }
  renderPrivacyCurtain();
  syncBgmMood();
}

// === 套用設定變更（線上送給伺服器 / 本機直接改草稿） ===
function applyConfigPatch(patch) {
  if (ui.screen === 'online_room') {
    wsSend({ type: 'update_config', config: patch });
    return;
  }
  const tmp = { phase: 'lobby', config: ui.draftConfig };
  updateConfig(tmp, patch);
  ui.draftConfig = tmp.config;
  render();
}

// === 全域事件代理 ===
rootEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  sound.unlock();

  // 首頁分頁切換
  if (btn.dataset.homeTab) {
    sound.playClick();
    ui.homeTab = btn.dataset.homeTab;
    render();
    return;
  }

  // 線上開房 / 加房
  if (btn.id === 'btn-create-room') {
    const nick = document.getElementById('inp-nick')?.value.trim() || '少俠蛙';
    ui.nickname = nick;
    localStorage.setItem('frog_wulin_nick', nick);
    sound.playClick();
    connectOnlineRoom(genRoomCode());
    return;
  }
  if (btn.id === 'btn-join-room') {
    const nick = document.getElementById('inp-nick')?.value.trim() || '少俠蛙';
    const code = document.getElementById('inp-join-code')?.value.trim() || '';
    ui.nickname = nick;
    ui.joinCode = code;
    localStorage.setItem('frog_wulin_nick', nick);
    sound.playClick();
    connectOnlineRoom(code);
    return;
  }
  if (btn.id === 'btn-copy-link') {
    const shareUrl = `${getShareBaseOrigin()}${location.pathname}?room=${encodeURIComponent(ui.onlineRoomCode)}`;
    navigator.clipboard?.writeText(shareUrl).then(() => showToast('📋 已複製邀請連結！快傳給朋友吧！')).catch(() => showToast(`房號：${ui.onlineRoomCode}`));
    sound.playClick();
    return;
  }
  if (btn.id === 'btn-leave-room' || btn.id === 'btn-exit-game') {
    sound.playClick();
    if (ui.screen === 'online_room') {
      disconnectOnline(true);
    } else {
      clearRevealTimers();
      ui.localState = null;
      ui.privacyLockedFor = null;
      ui.screen = 'home';
      render();
    }
    return;
  }
  if (btn.id === 'btn-online-add-ai') {
    sound.playClick();
    wsSend({ type: 'add_ai' });
    return;
  }
  if (btn.dataset.onlineKick) {
    sound.playClick();
    wsSend({ type: 'remove_player', targetId: btn.dataset.onlineKick });
    return;
  }
  if (btn.id === 'btn-online-start') {
    sound.playGoldBall(true);
    wsSend({ type: 'start_game' });
    return;
  }

  // 同機傳遞人數管理
  if (btn.id === 'btn-lp-add-human') {
    sound.playClick();
    const n = ui.localRoster.length + 1;
    ui.localRoster.push({ id: `lp_${Date.now()}`, name: `玩家${n}`, isAI: false, factionId: FACTIONS[n % FACTIONS.length].id });
    render();
    return;
  }
  if (btn.id === 'btn-lp-add-ai') {
    sound.playClick();
    const n = ui.localRoster.length + 1;
    ui.localRoster.push({ id: `lp_ai_${Date.now()}`, name: `電腦蛙${n}`, isAI: true, factionId: FACTIONS[n % FACTIONS.length].id });
    render();
    return;
  }
  if (btn.dataset.lpDel !== undefined) {
    sound.playClick();
    ui.localRoster.splice(Number(btn.dataset.lpDel), 1);
    render();
    return;
  }
  if (btn.id === 'btn-start-passplay') {
    startLocalPassPlay();
    return;
  }

  // 單機打 AI
  if (btn.dataset.soloAi) {
    sound.playClick();
    ui.soloAiCount = Number(btn.dataset.soloAi);
    render();
    return;
  }
  if (btn.id === 'btn-start-solo') {
    const nick = document.getElementById('inp-solo-nick')?.value.trim() || '少俠蛙';
    ui.nickname = nick;
    localStorage.setItem('frog_wulin_nick', nick);
    startLocalSolo();
    return;
  }

  // 規則與秘笈規模調整
  if (btn.dataset.cfgMode) {
    sound.playClick();
    applyConfigPatch({ gameMode: btn.dataset.cfgMode });
    return;
  }
  if (btn.dataset.cfgKo) {
    sound.playClick();
    applyConfigPatch({ koRule: btn.dataset.cfgKo });
    return;
  }
  if (btn.dataset.cfgHp) {
    sound.playClick();
    applyConfigPatch({ maxHp: Number(btn.dataset.cfgHp) });
    return;
  }
  if (btn.dataset.cfgTok) {
    sound.playClick();
    applyConfigPatch({ targetTokens: Number(btn.dataset.cfgTok) });
    return;
  }
  if (btn.dataset.cfgMcount !== undefined) {
    sound.playClick();
    applyConfigPatch({ manualCount: Number(btn.dataset.cfgMcount) });
    return;
  }
  if (btn.id === 'btn-toggle-manual-picker') {
    sound.playClick();
    ui.showManualPicker = !ui.showManualPicker;
    render();
    return;
  }
  if (btn.dataset.toggleManual) {
    sound.playClick();
    const curCfg = ui.screen === 'online_room' ? ui.onlineView.config : ui.draftConfig;
    const set = new Set(curCfg.enabledManualIds || []);
    const mid = btn.dataset.toggleManual;
    if (set.has(mid)) set.delete(mid);
    else set.add(mid);
    applyConfigPatch({ enabledManualIds: [...set] });
    return;
  }

  // 戰鬥階段操作
  if (btn.dataset.declarePol) {
    dispatchAction('declare_goldball', { polarity: btn.dataset.declarePol });
    return;
  }
  if (btn.dataset.pickFist) {
    sound.playClick();
    ui.selectedFistUid = btn.dataset.pickFist;
    render();
    return;
  }
  if (btn.dataset.pickCover) {
    sound.playClick();
    ui.selectedCoverUid = btn.dataset.pickCover;
    render();
    return;
  }
  if (btn.id === 'btn-lock-selection') {
    if (!ui.selectedFistUid) return;
    dispatchAction('submit_selection', { fistUid: ui.selectedFistUid, coverUid: ui.selectedCoverUid });
    return;
  }
  if (btn.dataset.jkSuit) {
    sound.playClick();
    ui.selectedJokerSuit = btn.dataset.jkSuit;
    render();
    return;
  }
  if (btn.dataset.jkPol) {
    sound.playClick();
    ui.selectedJokerPol = btn.dataset.jkPol;
    render();
    return;
  }
  if (btn.id === 'btn-confirm-joker') {
    dispatchAction('submit_joker', { suit: ui.selectedJokerSuit, polarity: ui.selectedJokerPol });
    return;
  }
  if (btn.id === 'btn-skip-reveal') {
    const view = getCurrentView();
    if (view?.lastRoundResult) finishRevealAnimations(view.lastRoundResult, view.yourPlayerId);
    return;
  }
  if (btn.id === 'btn-next-round') {
    sound.playClick();
    dispatchAction('next_round');
    return;
  }
  if (btn.id === 'btn-rematch') {
    sound.playGoldBall(true);
    dispatchAction('rematch');
    return;
  }
  if (btn.id === 'btn-back-lobby') {
    sound.playClick();
    wsSend({ type: 'back_to_lobby' });
    return;
  }
  if (btn.dataset.sendEmote) {
    wsSend({ type: 'emote', text: btn.dataset.sendEmote });
    return;
  }
});

// 表單輸入與滑桿監聽
rootEl.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'cfg-manual-range') {
    applyConfigPatch({ manualCount: Number(t.value) });
  } else if (t.dataset.lpName !== undefined) {
    ui.localRoster[Number(t.dataset.lpName)].name = t.value;
  } else if (t.id === 'inp-nick' || t.id === 'inp-solo-nick') {
    ui.nickname = t.value;
  } else if (t.id === 'inp-join-code') {
    ui.joinCode = t.value.toUpperCase();
  }
});

rootEl.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.lpFaction !== undefined) {
    ui.localRoster[Number(t.dataset.lpFaction)].factionId = t.value;
  } else if (t.id === 'sel-solo-faction') {
    ui.soloFactionId = t.value;
  } else if (t.id === 'sel-online-faction') {
    wsSend({ type: 'set_faction', factionId: t.value });
  }
});

// 解鎖防偷看交接幕
privacyEl.addEventListener('click', (e) => {
  if (e.target.closest('#btn-unlock-privacy')) {
    sound.unlock();
    sound.playClick();
    ui.privacyLockedFor = null;
    render();
  }
});

// 頂部工具列
const btnBgm = document.getElementById('btn-bgm');
function updateBgmButtonUI() {
  if (!btnBgm) return;
  const active = sound.bgmEnabled && !sound.muted;
  btnBgm.style.opacity = active ? '1' : '0.45';
  btnBgm.style.borderColor = active ? 'rgba(34, 211, 238, 0.65)' : '';
  btnBgm.title = active ? '背景音樂：開（點此關閉）' : '背景音樂：關（點此開啟）';
}
updateBgmButtonUI();

btnBgm?.addEventListener('click', () => {
  sound.setBgmEnabled(!sound.bgmEnabled);
  updateBgmButtonUI();
  showToast(sound.bgmEnabled ? '🎵 賽博武俠配樂已開啟！' : '🎵 背景音樂已暫停');
});

document.getElementById('btn-sound').addEventListener('click', (e) => {
  sound.setMuted(!sound.muted);
  e.currentTarget.textContent = sound.muted ? '🔇' : '🔊';
  updateBgmButtonUI();
  if (!sound.muted) sound.playClick();
});

// 瀏覽器首次點擊自動解鎖 Web Audio 並啟動動態配樂
const unlockOnce = () => {
  sound.unlock();
  updateBgmButtonUI();
};
window.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
window.addEventListener('keydown', unlockOnce, { once: true, passive: true });

document.getElementById('btn-frog').addEventListener('click', (e) => {
  frogMaster.setEnabled(!frogMaster.enabled);
  e.currentTarget.style.opacity = frogMaster.enabled ? '1' : '0.45';
});

document.getElementById('btn-codex').addEventListener('click', () => {
  sound.unlock();
  sound.playClick();
  codexModalEl.classList.remove('hidden');
  renderCodexModal();
});

document.getElementById('btn-close-codex').addEventListener('click', () => {
  codexModalEl.classList.add('hidden');
});

codexModalEl.addEventListener('click', (e) => {
  if (e.target === codexModalEl) {
    codexModalEl.classList.add('hidden');
    return;
  }
  const prevBtn = e.target.closest('[data-preview-manual]');
  if (prevBtn) {
    const m = MANUAL_MAP[prevBtn.dataset.previewManual];
    if (m) {
      sound.unlock();
      sound.playManualBreakout(true, m.category);
      fx.playManualMoveFX(m.id, '霓虹蛙掌門', m, true);
    }
    return;
  }
  const btn = e.target.closest('[data-codex-tab]');
  if (btn) {
    sound.playClick();
    ui.codexTab = btn.dataset.codexTab;
    renderCodexModal();
  }
});

// === 啟動初始化 ===
fx.init();
frogMaster.init();

// 本機開服時自動取得區網 IP，讓電腦上的 QR Code 可直接被同 Wi-Fi 手機掃描連線
if (location.protocol !== 'file:' && (location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
  fetch('./api/health')
    .then((r) => r.json())
    .then((d) => {
      if (d && d.lanUrl) {
        ui.lanOrigin = d.lanUrl;
        if (ui.screen === 'online_room' && ui.onlineView?.phase === 'lobby') render();
      }
    })
    .catch(() => {});
}

// 若網址帶有 ?room=XXXX，自動切換到線上分頁並填入房號
const initParams = new URLSearchParams(location.search);
const urlRoom = initParams.get('room');
if (urlRoom) {
  ui.homeTab = 'online';
  ui.joinCode = urlRoom.toUpperCase().slice(0, 6);
  render();
  showToast(`🏮 已偵測邀請房號【${ui.joinCode}】，輸入暱稱點「加入房間」即可開打！`);
} else {
  render();
}
