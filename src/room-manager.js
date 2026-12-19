// 《青蛙武林野球拳》共用多人連線房間控制器
// 同時驅動 Cloudflare Durable Object (src/worker.js) 與本機 Node WebSocket (server.mjs)

import { AI_PERSONALITIES, FACTIONS } from '../public/shared/manuals.js';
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
  getPublicView,
} from '../public/shared/engine.js';

const AI_NAMES = ['喬峰蛙', '令狐蛙', '楊過蛙', '小龍蛙', '老頑童蛙', '東方蛙'];

export class FrogRoomController {
  constructor(roomCode, savedState = null, onPersist = null) {
    this.roomCode = roomCode;
    this.state = savedState || createGameState();
    this.onPersist = onPersist;
    this.aiSeq = 1;
  }

  persist() {
    if (this.onPersist) {
      try {
        this.onPersist(this.state);
      } catch (err) {
        console.error('[FrogRoom] persist error:', err);
      }
    }
  }

  getPlayer(playerId) {
    return this.state.players.find((p) => p.id === playerId) || null;
  }

  getPublicViewFor(playerId) {
    return {
      roomCode: this.roomCode,
      yourPlayerId: playerId,
      ...getPublicView(this.state, playerId),
    };
  }

  // 處理客戶端訊息，回傳 { broadcast: boolean, event?: object, error?: string }
  handleMessage(playerId, msg) {
    if (!msg || typeof msg.type !== 'string') {
      return { error: '無效訊息格式' };
    }

    try {
      switch (msg.type) {
        case 'join': {
          const existing = this.getPlayer(playerId);
          if (existing) {
            existing.connected = true;
            if (msg.name && this.state.phase === 'lobby') {
              existing.name = String(msg.name).trim().slice(0, 12) || existing.name;
            }
          } else {
            if (this.state.phase !== 'lobby') {
              return { error: '本房已開戰！請等本局結束或開新房' };
            }
            addPlayer(this.state, {
              id: playerId,
              name: msg.name || `武者 ${this.state.players.length + 1}`,
              isAI: false,
            });
          }
          this.persist();
          return { broadcast: true };
        }

        case 'update_config': {
          const p = this.getPlayer(playerId);
          if (!p || !p.isHost) return { error: '僅房主可調整規則設定' };
          updateConfig(this.state, msg.config || {});
          this.persist();
          return { broadcast: true };
        }

        case 'set_faction': {
          if (this.state.phase !== 'lobby') return { error: '開戰後無法更換門派' };
          setPlayerFaction(this.state, playerId, msg.factionId);
          this.persist();
          return { broadcast: true };
        }

        case 'add_ai': {
          const p = this.getPlayer(playerId);
          if (!p || !p.isHost) return { error: '僅房主可加入電腦武者' };
          if (this.state.phase !== 'lobby') return { error: '開戰後無法新增電腦武者' };
          const usedNames = new Set(this.state.players.map((x) => x.name));
          const aiName = AI_NAMES.find((n) => !usedNames.has(n)) || `電腦蛙${this.aiSeq++}`;
          const style = msg.aiStyle || AI_PERSONALITIES[this.state.players.length % AI_PERSONALITIES.length].id;
          addPlayer(this.state, {
            id: `ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: aiName,
            isAI: true,
            aiStyle: style,
          });
          this.persist();
          return { broadcast: true };
        }

        case 'remove_player': {
          const p = this.getPlayer(playerId);
          if (!p || !p.isHost) return { error: '僅房主可移除成員' };
          if (this.state.phase !== 'lobby') return { error: '對戰中無法移除成員' };
          if (msg.targetId === playerId) return { error: '房主不能移除自己' };
          removePlayer(this.state, msg.targetId);
          this.persist();
          return { broadcast: true };
        }

        case 'start_game': {
          const p = this.getPlayer(playerId);
          if (!p || !p.isHost) return { error: '僅房主可按下開戰' };
          startGame(this.state);
          stepAIActions(this.state);
          this.persist();
          return { broadcast: true };
        }

        case 'declare_goldball': {
          declareGoldBall(this.state, playerId, msg.polarity);
          stepAIActions(this.state);
          this.persist();
          return { broadcast: true };
        }

        case 'submit_selection': {
          submitSelection(this.state, playerId, {
            fistUid: msg.fistUid,
            coverUid: msg.coverUid,
          });
          stepAIActions(this.state);
          this.persist();
          return { broadcast: true };
        }

        case 'submit_joker': {
          submitJokerChoice(this.state, playerId, {
            suit: msg.suit,
            polarity: msg.polarity,
          });
          this.persist();
          return { broadcast: true };
        }

        case 'next_round': {
          const p = this.getPlayer(playerId);
          if (!p) return { error: '非本房成員' };
          if (this.state.phase !== 'reveal') return { broadcast: false };
          nextRound(this.state);
          stepAIActions(this.state);
          this.persist();
          return { broadcast: true };
        }

        case 'rematch': {
          const p = this.getPlayer(playerId);
          if (!p || !p.isHost) return { error: '僅房主可重開一局' };
          startGame(this.state);
          stepAIActions(this.state);
          this.persist();
          return { broadcast: true };
        }

        case 'back_to_lobby': {
          const p = this.getPlayer(playerId);
          if (!p || !p.isHost) return { error: '僅房主可返回大廳' };
          this.state.phase = 'lobby';
          this.state.round = 0;
          this.state.lastRoundResult = null;
          this.state.submissions = {};
          this.persist();
          return { broadcast: true };
        }

        case 'emote': {
          const p = this.getPlayer(playerId);
          if (!p) return { broadcast: false };
          return {
            broadcast: false,
            event: {
              type: 'emote',
              playerId,
              playerName: p.name,
              text: String(msg.text || '🐸 呱！').slice(0, 20),
            },
          };
        }

        case 'ping': {
          return { broadcast: false, reply: { type: 'pong', ts: Date.now() } };
        }

        default:
          return { error: `未知指令：${msg.type}` };
      }
    } catch (err) {
      return { error: err.message || '操作失敗' };
    }
  }

  handleDisconnect(playerId) {
    const p = this.getPlayer(playerId);
    if (!p) return false;
    p.connected = false;
    this.persist();
    return true;
  }
}
