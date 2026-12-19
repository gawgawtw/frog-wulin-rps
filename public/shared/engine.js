// 《青蛙武林野球拳》核心共用規則引擎
// 支援：線上多人開房 (WebSocket) / 同機傳遞 (Pass & Play) / 單機打 AI
// 全 24 種金庸武學秘笈 + 6 大青蛙門派 + 執金球人 + 鬼牌後發/雙鬼爆破 + 扣命奪令重生制

import {
  SUITS,
  POLARITIES,
  FACTIONS,
  FACTION_MAP,
  MANUALS,
  MANUAL_MAP,
  FEINT_CARD,
  AI_PERSONALITIES,
  DEFAULT_CONFIG,
  getDefaultEnabledManualIds,
  createFistDeck,
  createManualDeck,
} from './manuals.js';

export function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function suitBeats(a, b) {
  return Boolean(SUITS[a] && SUITS[a].beats === b);
}

export function counterSuit(targetSuit) {
  if (targetSuit === 'scissors') return 'rock';
  if (targetSuit === 'rock') return 'paper';
  if (targetSuit === 'paper') return 'scissors';
  return 'rock';
}

export function createGameState(customConfig = {}) {
  const manualCount =
    typeof customConfig.manualCount === 'number'
      ? Math.max(0, Math.min(MANUALS.length, customConfig.manualCount))
      : DEFAULT_CONFIG.manualCount;
  const enabledManualIds = Array.isArray(customConfig.enabledManualIds)
    ? customConfig.enabledManualIds.filter((id) => MANUAL_MAP[id])
    : getDefaultEnabledManualIds(manualCount);

  return {
    phase: 'lobby', // 'lobby' | 'goldball' | 'select' | 'joker_pick' | 'reveal' | 'gameover'
    round: 0,
    config: {
      ...DEFAULT_CONFIG,
      ...customConfig,
      manualCount: enabledManualIds.length,
      enabledManualIds,
    },
    players: [],
    fistDeck: [],
    fistDiscard: [],
    manualDeck: [],
    manualDiscard: [],
    goldBallIndex: 0,
    goldBallPolarity: null, // 'yang' | 'yin'
    jokerPickerId: null,
    jokerPreviewCards: null, // { [playerId]: card } during joker_pick
    submissions: {}, // { [playerId]: { fistCard, coverCard, isFeint, jokerChoice } }
    lastRoundResult: null,
    winnerIds: [],
    history: [],
  };
}

export function updateConfig(state, patch = {}) {
  if (state.phase !== 'lobby') return state;
  const next = { ...state.config, ...patch };
  if (patch.gameMode === 'beginner') {
    next.gameMode = 'beginner';
  } else if (patch.gameMode === 'wulin') {
    next.gameMode = 'wulin';
  }

  if (Array.isArray(patch.enabledManualIds)) {
    next.enabledManualIds = [...new Set(patch.enabledManualIds.filter((id) => MANUAL_MAP[id]))];
    next.manualCount = next.enabledManualIds.length;
  } else if (typeof patch.manualCount === 'number') {
    const c = Math.max(0, Math.min(MANUALS.length, Math.round(patch.manualCount)));
    next.manualCount = c;
    next.enabledManualIds = getDefaultEnabledManualIds(c);
  }

  if (typeof next.maxHp === 'number') {
    next.maxHp = Math.max(2, Math.min(6, Math.round(next.maxHp)));
  }
  if (typeof next.targetTokens === 'number') {
    next.targetTokens = Math.max(3, Math.min(12, Math.round(next.targetTokens)));
  }
  if (next.koRule !== 'respawn' && next.koRule !== 'eliminate') {
    next.koRule = 'respawn';
  }
  state.config = next;
  return state;
}

export function addPlayer(state, { id, name, isAI = false, aiStyle = null, factionId = null, isHost = false }) {
  if (state.players.length >= 6) {
    throw new Error('房間已滿（最多 6 位武者）');
  }
  if (state.players.some((p) => p.id === id)) {
    return state.players.find((p) => p.id === id);
  }
  const usedFactions = new Set(state.players.map((p) => p.factionId));
  const fallbackFaction = FACTIONS.find((f) => !usedFactions.has(f.id)) || FACTIONS[state.players.length % FACTIONS.length];
  const chosenFaction = (factionId && FACTION_MAP[factionId]) ? factionId : fallbackFaction.id;
  const style = isAI ? (aiStyle || AI_PERSONALITIES[state.players.length % AI_PERSONALITIES.length].id) : null;

  const player = {
    id,
    name: (name || `武者 ${state.players.length + 1}`).trim().slice(0, 12),
    isAI,
    aiStyle: style,
    isHost: isHost || state.players.length === 0,
    connected: true,
    factionId: chosenFaction,
    hp: state.config.maxHp,
    maxHp: state.config.maxHp,
    tokens: 0,
    eliminated: false,
    fistHand: [],
    manualHand: [],
    stats: {
      wins: 0,
      reversals: 0,
      feintWins: 0,
      koDeals: 0,
      koCount: 0,
      jokerPlays: 0,
    },
  };
  state.players.push(player);
  return player;
}

export function removePlayer(state, playerId) {
  const idx = state.players.findIndex((p) => p.id === playerId);
  if (idx === -1) return false;
  const wasHost = state.players[idx].isHost;
  state.players.splice(idx, 1);
  if (wasHost && state.players.length > 0) {
    const nextHuman = state.players.find((p) => !p.isAI) || state.players[0];
    nextHuman.isHost = true;
  }
  return true;
}

export function setPlayerFaction(state, playerId, factionId) {
  const p = state.players.find((x) => x.id === playerId);
  if (!p || !FACTION_MAP[factionId]) return false;
  p.factionId = factionId;
  return true;
}

function drawFistCards(state, player, targetCount = 5, rng = Math.random) {
  while (player.fistHand.length < targetCount) {
    if (state.fistDeck.length === 0) {
      if (state.fistDiscard.length === 0) break;
      state.fistDeck = shuffle(state.fistDiscard, rng);
      state.fistDiscard = [];
    }
    player.fistHand.push(state.fistDeck.pop());
  }
}

export function drawManualCards(state, player, count = 1, maxHand = 5, rng = Math.random) {
  if (!isManualSystemActive(state)) return 0;
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (player.manualHand.length >= maxHand) break;
    if (state.manualDeck.length === 0) {
      if (state.manualDiscard.length === 0) break;
      state.manualDeck = shuffle(state.manualDiscard, rng);
      state.manualDiscard = [];
    }
    if (state.manualDeck.length === 0) break;
    player.manualHand.push(state.manualDeck.pop());
    drawn++;
  }
  return drawn;
}

export function isManualSystemActive(state) {
  return state.config.gameMode === 'wulin' && state.config.enabledManualIds.length > 0;
}

export function getActivePlayers(state) {
  return state.players.filter((p) => !p.eliminated);
}

export function getGoldBallHolder(state) {
  const active = getActivePlayers(state);
  if (active.length === 0) return null;
  const direct = state.players[state.goldBallIndex];
  if (direct && !direct.eliminated) return direct;
  return active[0];
}

export function startGame(state, rng = Math.random) {
  if (state.players.length < 2) {
    throw new Error('至少需要 2 位武者才能開戰（可先新增 AI 電腦補位）');
  }
  state.round = 1;
  state.winnerIds = [];
  state.history = [];
  state.lastRoundResult = null;
  state.submissions = {};
  state.jokerPickerId = null;
  state.jokerPreviewCards = null;
  state.goldBallPolarity = null;
  state.goldBallIndex = Math.floor(rng() * state.players.length);

  state.fistDeck = shuffle(createFistDeck(), rng);
  state.fistDiscard = [];
  state.manualDeck = shuffle(createManualDeck(state.config.enabledManualIds), rng);
  state.manualDiscard = [];

  const isWulin = state.config.gameMode === 'wulin';
  for (const p of state.players) {
    const bonusHp = (isWulin && p.factionId === 'shaolin') ? 1 : 0;
    p.maxHp = state.config.maxHp + bonusHp;
    p.hp = p.maxHp;
    p.tokens = 0;
    p.eliminated = false;
    p.fistHand = [];
    p.manualHand = [];
    p.stats = { wins: 0, reversals: 0, feintWins: 0, koDeals: 0, koCount: 0, jokerPlays: 0 };

    drawFistCards(state, p, 5, rng);
    if (isManualSystemActive(state)) {
      const startManuals = 3 + (p.factionId === 'xiaoyao' ? 1 : 0);
      drawManualCards(state, p, startManuals, 5, rng);
    }
  }

  state.phase = 'goldball';
  return state;
}

export function declareGoldBall(state, playerId, polarity) {
  if (state.phase !== 'goldball') throw new Error('目前非執金球人宣告階段');
  const holder = getGoldBallHolder(state);
  if (!holder || holder.id !== playerId) throw new Error('只有本回合執金球人能宣告陰陽令');
  if (polarity !== 'yang' && polarity !== 'yin') throw new Error('陰陽宣告無效');

  state.goldBallPolarity = polarity;
  state.submissions = {};
  state.jokerPickerId = null;
  state.jokerPreviewCards = null;
  state.phase = 'select';
  return state;
}

export function submitSelection(state, playerId, { fistUid, coverUid = 'FEINT' }, rng = Math.random) {
  if (state.phase !== 'select') throw new Error('目前非選牌階段');
  const player = state.players.find((p) => p.id === playerId && !p.eliminated);
  if (!player) throw new Error('玩家不存在或已退場');
  if (state.submissions[playerId]) throw new Error('本回合已鎖定出招');

  const fistIdx = player.fistHand.findIndex((c) => c.uid === fistUid);
  if (fistIdx === -1) throw new Error('手牌中找不到指定的拳牌');
  const [fistCard] = player.fistHand.splice(fistIdx, 1);

  let coverCard = null;
  let isFeint = false;
  if (isManualSystemActive(state)) {
    if (!coverUid || coverUid === 'FEINT') {
      isFeint = true;
    } else {
      const mIdx = player.manualHand.findIndex((c) => c.uid === coverUid);
      if (mIdx === -1) {
        // Fallback to feint safely if invalid
        isFeint = true;
      } else {
        [coverCard] = player.manualHand.splice(mIdx, 1);
      }
    }
  }

  if (fistCard.isJoker) {
    player.stats.jokerPlays += 1;
  }

  state.submissions[playerId] = {
    fistCard,
    coverCard,
    isFeint,
    jokerChoice: null,
  };

  // Check if all active players submitted
  const active = getActivePlayers(state);
  const allSubmitted = active.every((p) => Boolean(state.submissions[p.id]));
  if (allSubmitted) {
    const jokerHolders = active.filter((p) => state.submissions[p.id].fistCard.isJoker);
    if (jokerHolders.length === 1) {
      // Exactly 1 Joker -> enters joker_pick phase so holder sees everyone else's fist cards!
      state.jokerPickerId = jokerHolders[0].id;
      const preview = {};
      for (const p of active) {
        preview[p.id] = state.submissions[p.id].fistCard;
      }
      state.jokerPreviewCards = preview;
      state.phase = 'joker_pick';
    } else {
      // 0 Jokers or 2+ Jokers (Double Joker Explosion!) -> resolve immediately
      resolveRound(state, rng);
    }
  }
  return state;
}

export function submitJokerChoice(state, playerId, { suit, polarity }, rng = Math.random) {
  if (state.phase !== 'joker_pick') throw new Error('目前非鬼牌後發選拳階段');
  if (state.jokerPickerId !== playerId) throw new Error('只有持有蛙皇鬼牌的武者能選拳');
  if (!['scissors', 'rock', 'paper'].includes(suit)) throw new Error('無效拳種');
  if (!['yang', 'yin'].includes(polarity)) throw new Error('無效陰陽屬性');

  state.submissions[playerId].jokerChoice = { suit, polarity };
  resolveRound(state, rng);
  return state;
}

// 核心純拳面判定函數（可於 Stage 1 初判 與 Stage 2 改拳/改陰陽/改攻後複判共用）
function evaluateFistBattle(entries, activePolarity) {
  const valid = entries.filter((e) => !e.disqualified);
  const disqualifiedIds = entries.filter((e) => e.disqualified).map((e) => e.playerId);

  if (valid.length === 0) {
    return {
      winners: [],
      losers: [...disqualifiedIds],
      tieReason: '💥 雙鬼相撞全場炸裂，本回合無勝者！',
      decidedBy: 'double_joker',
    };
  }
  if (valid.length === 1) {
    return {
      winners: [valid[0].playerId],
      losers: [...disqualifiedIds],
      tieReason: '💥 對手雙鬼自爆，不戰而勝！',
      decidedBy: 'double_joker',
    };
  }

  const distinctSuits = [...new Set(valid.map((e) => e.suit))];

  // 1. 若剛好 2 種拳種 -> 經典剪刀石頭布剋制！
  if (distinctSuits.length === 2) {
    const [s1, s2] = distinctSuits;
    const winSuit = suitBeats(s1, s2) ? s1 : s2;
    const loseSuit = winSuit === s1 ? s2 : s1;
    const winners = valid.filter((e) => e.suit === winSuit).map((e) => e.playerId);
    const losers = [
      ...valid.filter((e) => e.suit === loseSuit).map((e) => e.playerId),
      ...disqualifiedIds,
    ];
    return {
      winners,
      losers,
      tieReason: `${SUITS[winSuit].emoji} ${SUITS[winSuit].name}剋制 ${SUITS[loseSuit].emoji} ${SUITS[loseSuit].name}！`,
      decidedBy: 'rps',
    };
  }

  // 2. 三拳齊出 或 全員同拳 -> 執金球人「陰陽令」判定！
  const prefix = distinctSuits.length === 3 ? '三拳齊出平局' : `全員同出${SUITS[distinctSuits[0]].name}`;
  const distinctPols = [...new Set(valid.map((e) => e.polarity))];
  if (distinctPols.length === 2) {
    const winners = valid.filter((e) => e.polarity === activePolarity).map((e) => e.playerId);
    const losers = [
      ...valid.filter((e) => e.polarity !== activePolarity).map((e) => e.playerId),
      ...disqualifiedIds,
    ];
    const polInfo = POLARITIES[activePolarity];
    return {
      winners,
      losers,
      tieReason: `${prefix} → 執金球人【${polInfo.emoji} ${polInfo.name}勝】制霸！`,
      decidedBy: 'polarity',
    };
  }

  // 3. 陰陽也全相同 -> 攻擊力數值決戰！
  const maxPower = Math.max(...valid.map((e) => e.power));
  const minPower = Math.min(...valid.map((e) => e.power));
  if (maxPower > minPower) {
    const winners = valid.filter((e) => e.power === maxPower).map((e) => e.playerId);
    const losers = [
      ...valid.filter((e) => e.power < maxPower).map((e) => e.playerId),
      ...disqualifiedIds,
    ];
    return {
      winners,
      losers,
      tieReason: `${prefix}且陰陽相同 → 攻擊力對決（最高 ${maxPower} 攻勝出）！`,
      decidedBy: 'power',
    };
  }

  // 4. 完全平手
  return {
    winners: [],
    losers: [...disqualifiedIds],
    tieReason: `${prefix}、陰陽與攻力全同，棋逢敵手平手收場！`,
    decidedBy: 'draw',
  };
}

// 完整兩段式回合結算引擎
export function resolveRound(state, rng = Math.random) {
  const active = getActivePlayers(state);
  const holder = getGoldBallHolder(state);
  const isWulin = state.config.gameMode === 'wulin';
  const manualsEnabled = isManualSystemActive(state);

  // 0. 整理所有出牌與鬼牌判定
  const jokerIds = active.filter((p) => state.submissions[p.id].fistCard.isJoker).map((p) => p.id);
  const doubleJokerExplosion = jokerIds.length >= 2;

  const entries = active.map((p) => {
    const sub = state.submissions[p.id];
    const card = sub.fistCard;
    let suit = card.suit;
    let polarity = card.polarity;
    let power = card.power;
    let disqualified = false;

    if (card.isJoker) {
      if (doubleJokerExplosion) {
        disqualified = true;
      } else if (sub.jokerChoice) {
        suit = sub.jokerChoice.suit;
        polarity = sub.jokerChoice.polarity;
        power = 4;
      } else {
        suit = 'rock';
        polarity = state.goldBallPolarity || 'yang';
        power = 4;
      }
    }

    return {
      playerId: p.id,
      playerName: p.name,
      factionId: p.factionId,
      rawCard: card,
      suit,
      polarity,
      basePower: power,
      power,
      disqualified,
      isJoker: card.isJoker,
      jokerChoice: sub.jokerChoice,
      coverCard: sub.coverCard,
      manualId: sub.coverCard ? sub.coverCard.manualId : null,
      isFeint: sub.isFeint,
      sealed: false,
      immuneAllDamage: false,
      immuneIndirect: false,
      immuneBaseDamage: false,
      optedOut: false,
      hpBefore: p.hp,
      tokensBefore: p.tokens,
    };
  });

  const entryMap = Object.fromEntries(entries.map((e) => [e.playerId, e]));
  const playerMap = Object.fromEntries(active.map((p) => [p.id, p]));

  // === STAGE 1: 拳面基礎結算（含門派攻擊力被動，不含秘笈）===
  let effectivePolarity = state.goldBallPolarity || 'yang';
  const stage1Entries = entries.map((e) => {
    let pwr = e.basePower;
    if (isWulin && !e.disqualified) {
      if (e.factionId === 'shaolin' && e.suit === 'rock') pwr += 1;
      if (e.factionId === 'huashan' && e.suit === 'scissors') pwr += 1;
      if (e.factionId === 'wudang' && e.polarity === effectivePolarity) pwr += 2;
    }
    return { ...e, power: pwr };
  });

  const stage1Eval = evaluateFistBattle(stage1Entries, effectivePolarity);
  const stage1Snapshot = {
    goldBallHolderId: holder ? holder.id : null,
    goldBallPolarity: effectivePolarity,
    doubleJokerExplosion,
    jokerIds,
    reason: stage1Eval.tieReason,
    decidedBy: stage1Eval.decidedBy,
    winners: [...stage1Eval.winners],
    losers: [...stage1Eval.losers],
    cards: stage1Entries.map((e) => ({
      playerId: e.playerId,
      playerName: e.playerName,
      suit: e.suit,
      polarity: e.polarity,
      power: e.power,
      basePower: e.basePower,
      isJoker: e.isJoker,
      disqualified: e.disqualified,
    })),
  };

  // === STAGE 2: 24 種金庸武學秘笈破框逆轉結算 ===
  const manualEvents = [];
  const revealedManuals = entries.filter((e) => e.manualId && MANUAL_MAP[e.manualId]);

  // Helper to apply faction passives before final power eval
  const applyFactionPower = (e, pol) => {
    if (!isWulin || e.disqualified) return;
    if (e.factionId === 'shaolin' && e.suit === 'rock') e.power += 1;
    if (e.factionId === 'huashan' && e.suit === 'scissors') e.power += 1;
    if (e.factionId === 'wudang' && e.polarity === pol) e.power += 2;
  };

  // Priority 0: 化功大法 (封印本回合其他所有秘笈)
  const huagongUsers = revealedManuals.filter((e) => e.manualId === 'huagong');
  if (huagongUsers.length > 0) {
    for (const hu of huagongUsers) {
      const victims = revealedManuals.filter((other) => other.playerId !== hu.playerId);
      for (const v of victims) v.sealed = true;
      manualEvents.push({
        playerId: hu.playerId,
        playerName: hu.playerName,
        manualId: 'huagong',
        manual: MANUAL_MAP.huagong,
        effectLog: victims.length > 0
          ? `封印了 ${victims.map((v) => `${v.playerName}的【${MANUAL_MAP[v.manualId].name}】`).join('、')}！全場回歸純拳對決！`
          : '釋放毒掌化功，但場上無其他秘笈可封！',
        flippedOutcome: victims.length > 0,
      });
    }
    if (huagongUsers.length >= 2) {
      for (const hu of huagongUsers) hu.sealed = true;
    }
  }

  const activeManuals = () => revealedManuals.filter((e) => !e.sealed);

  // Priority 1: 改陰陽 / 改拳種（乾坤大挪移、天山折梅手、左右互搏）
  for (const e of activeManuals().filter((x) => x.manualId === 'qiankun')) {
    effectivePolarity = effectivePolarity === 'yang' ? 'yin' : 'yang';
    e.power += 2;
    manualEvents.push({
      playerId: e.playerId,
      playerName: e.playerName,
      manualId: 'qiankun',
      manual: MANUAL_MAP.qiankun,
      effectLog: `乾坤顛倒！本回合陰陽令強制翻轉為【${POLARITIES[effectivePolarity].emoji} ${POLARITIES[effectivePolarity].name}勝】，且自身攻 +2！`,
      flippedOutcome: true,
    });
  }

  for (const e of activeManuals().filter((x) => x.manualId === 'zhemei')) {
    if (!e.disqualified) {
      let targetSuit = null;
      if (holder && holder.id !== e.playerId && entryMap[holder.id] && !entryMap[holder.id].disqualified) {
        targetSuit = entryMap[holder.id].suit;
      } else {
        const oppSuits = entries.filter((x) => x.playerId !== e.playerId && !x.disqualified).map((x) => x.suit);
        if (oppSuits.length > 0) {
          const counts = {};
          for (const s of oppSuits) counts[s] = (counts[s] || 0) + 1;
          targetSuit = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        }
      }
      if (targetSuit) {
        const newSuit = counterSuit(targetSuit);
        e.suit = newSuit;
        e.power += 1;
        manualEvents.push({
          playerId: e.playerId,
          playerName: e.playerName,
          manualId: 'zhemei',
          manual: MANUAL_MAP.zhemei,
          effectLog: `隨手化招！改出【${SUITS[newSuit].emoji} ${SUITS[newSuit].name}】精準剋制對手，攻 +1！`,
          flippedOutcome: true,
        });
      }
    }
  }

  for (const e of activeManuals().filter((x) => x.manualId === 'zuoyou')) {
    if (!e.disqualified) {
      const oldSuit = e.suit;
      let bestSuit = oldSuit;
      let bestScore = -99;
      for (const cand of ['scissors', 'rock', 'paper']) {
        const sim = entries.map((x) => (x.playerId === e.playerId ? { ...x, suit: cand, power: x.power + 1 } : x));
        const ev = evaluateFistBattle(sim, effectivePolarity);
        const sc = ev.winners.includes(e.playerId) ? 2 : (!ev.losers.includes(e.playerId) ? 1 : 0);
        if (sc > bestScore) {
          bestScore = sc;
          bestSuit = cand;
        }
      }
      e.suit = bestSuit;
      e.power += 1;
      manualEvents.push({
        playerId: e.playerId,
        playerName: e.playerName,
        manualId: 'zuoyou',
        manual: MANUAL_MAP.zuoyou,
        effectLog: bestSuit !== oldSuit
          ? `左右互搏雙招齊發！臨陣切換為【${SUITS[bestSuit].emoji} ${SUITS[bestSuit].name}】並攻 +1！`
          : `左右互搏雙拳疊勁！維持【${SUITS[bestSuit].emoji} ${SUITS[bestSuit].name}】並攻 +1！`,
        flippedOutcome: bestSuit !== oldSuit,
      });
    }
  }

  // Apply faction passives after polarity/suit adjustments
  for (const e of entries) applyFactionPower(e, effectivePolarity);

  // Priority 2: 攻擊力與屬性強化（降龍、黯然、打狗、九陽、九陰、蛤蟆功、碧海潮生曲）
  for (const e of activeManuals()) {
    const id = e.manualId;
    if (id === 'xianglong') {
      e.power += 3;
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: id, manual: MANUAL_MAP[id],
        effectLog: '亢龍有悔！自身攻擊力 +3，若勝出將震傷所有敗者（-2 命）！', flippedOutcome: false,
      });
    } else if (id === 'anran') {
      const missing = Math.max(0, playerMap[e.playerId].maxHp - e.hpBefore);
      const bonus = missing * 2;
      e.power += bonus;
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: id, manual: MANUAL_MAP[id],
        effectLog: missing > 0
          ? `傷勢催發悲愴掌力！已失 ${missing} 命 → 攻擊力 +${bonus}！`
          : '滿血狀態掌力尚輕（+0 攻），但招意猶存！',
        flippedOutcome: bonus > 0,
      });
    } else if (id === 'dagou') {
      e.power += 2;
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: id, manual: MANUAL_MAP[id],
        effectLog: '打狗棒法靈動搶攻！攻擊力 +2，勝出時再多奪 1 枚武林令！', flippedOutcome: false,
      });
    } else if (id === 'jiuyang') {
      e.polarity = 'yang';
      e.power += 2;
      e.immuneIndirect = true;
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: id, manual: MANUAL_MAP[id],
        effectLog: '至陽護體！化為【☀️ 陽屬性】、攻 +2，並免疫反傷與生死符！', flippedOutcome: true,
      });
    } else if (id === 'jiuyin') {
      e.polarity = 'yin';
      e.power += 2;
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: id, manual: MANUAL_MAP[id],
        effectLog: '陰風陣陣！化為【🌑 陰屬性】、攻 +2，勝出將撕毀敗者秘笈！', flippedOutcome: true,
      });
    } else if (id === 'hamagong') {
      e.power = e.power * 2;
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: id, manual: MANUAL_MAP[id],
        effectLog: `呱——！！青蛙本命蛤蟆功蓄力爆發，攻擊力翻倍暴衝至 ${e.power}！`, flippedOutcome: true,
      });
    }
  }

  // 碧海潮生曲 runs after buffs so it zeroes out other players' attack cleanly
  for (const e of activeManuals().filter((x) => x.manualId === 'bihai')) {
    for (const other of entries) {
      if (other.playerId !== e.playerId) other.power = 0;
    }
    manualEvents.push({
      playerId: e.playerId, playerName: e.playerName, manualId: 'bihai', manual: MANUAL_MAP.bihai,
      effectLog: '魔音貫耳！全場其他武者本回合攻擊力通通歸零（0 攻）！', flippedOutcome: true,
    });
  }

  // 重新結算拳面勝負（反映 Priority 1 & 2 變招與攻擊力改動）
  const stage2Eval = evaluateFistBattle(entries, effectivePolarity);
  let winners = new Set(stage2Eval.winners);
  let losers = new Set(stage2Eval.losers);

  // Priority 3: 勝負大逆轉（斗轉星移、獨孤九劍）
  const douzhuanUsers = activeManuals().filter((x) => x.manualId === 'douzhuan');
  if (douzhuanUsers.length > 0) {
    if (douzhuanUsers.length % 2 === 1) {
      if (winners.size === 0 && losers.size === 0) {
        // Draw -> douzhuan user claims victory!
        const du = douzhuanUsers[0];
        winners = new Set([du.playerId]);
        losers = new Set(entries.filter((x) => x.playerId !== du.playerId).map((x) => x.playerId));
      } else {
        const oldW = new Set(winners);
        const oldL = new Set(losers);
        winners = oldL;
        losers = oldW;
      }
      for (const du of douzhuanUsers) {
        playerMap[du.playerId].stats.reversals += 1;
        manualEvents.push({
          playerId: du.playerId, playerName: du.playerName, manualId: 'douzhuan', manual: MANUAL_MAP.douzhuan,
          effectLog: '🌌 斗轉星移發威！本回合全場勝敗瞬間大反轉！', flippedOutcome: true,
        });
      }
    } else {
      for (const du of douzhuanUsers) {
        manualEvents.push({
          playerId: du.playerId, playerName: du.playerName, manualId: 'douzhuan', manual: MANUAL_MAP.douzhuan,
          effectLog: '雙重斗轉星移互相牽引，負負得正勝負維持不變！', flippedOutcome: false,
        });
      }
    }
  }

  const duguBonusTokenIds = new Set();
  for (const e of activeManuals().filter((x) => x.manualId === 'dugu')) {
    const othersUsedRealManual = revealedManuals.some((other) => other.playerId !== e.playerId);
    if (othersUsedRealManual) {
      if (!winners.has(e.playerId)) {
        losers.delete(e.playerId);
        winners.add(e.playerId);
        playerMap[e.playerId].stats.reversals += 1;
        manualEvents.push({
          playerId: e.playerId, playerName: e.playerName, manualId: 'dugu', manual: MANUAL_MAP.dugu,
          effectLog: '🗡️ 獨孤九劍看破敵招！強行破陣反殺，逆轉搶進勝者行列！', flippedOutcome: true,
        });
      } else {
        duguBonusTokenIds.add(e.playerId);
        manualEvents.push({
          playerId: e.playerId, playerName: e.playerName, manualId: 'dugu', manual: MANUAL_MAP.dugu,
          effectLog: '🗡️ 獨孤九劍乘勝追擊！破盡敵招再奪 +1 武林令！', flippedOutcome: true,
        });
      }
    } else {
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: 'dugu', manual: MANUAL_MAP.dugu,
        effectLog: '全場對手皆未出真秘笈，獨孤九劍無招可破！', flippedOutcome: false,
      });
    }
  }

  // Prepare per-player delta ledger
  const deltas = {};
  for (const p of active) {
    deltas[p.id] = {
      playerId: p.id,
      playerName: p.name,
      hpDelta: 0,
      tokenDelta: 0,
      cardsDrawn: 0,
      cardsBurned: 0,
      koTriggered: false,
      koBountyTo: null,
      eliminated: false,
      reasons: [],
    };
  }

  // Priority 4: 護體 / 閃避 / 太極反傷
  for (const e of activeManuals().filter((x) => x.manualId === 'jinzhong')) {
    e.immuneAllDamage = true;
    manualEvents.push({
      playerId: e.playerId, playerName: e.playerName, manualId: 'jinzhong', manual: MANUAL_MAP.jinzhong,
      effectLog: '🔔 金鐘護體展開！本回合完全免疫任何扣命傷害！', flippedOutcome: losers.has(e.playerId),
    });
  }

  for (const e of activeManuals().filter((x) => x.manualId === 'lingbo')) {
    e.immuneAllDamage = true;
    const drawn = drawManualCards(state, playerMap[e.playerId], 1, 5, rng);
    deltas[e.playerId].cardsDrawn += drawn;
    manualEvents.push({
      playerId: e.playerId, playerName: e.playerName, manualId: 'lingbo', manual: MANUAL_MAP.lingbo,
      effectLog: `💨 凌波微步輕靈閃避所有傷害${drawn > 0 ? '，並順手補抽 1 張秘笈' : ''}！`,
      flippedOutcome: losers.has(e.playerId),
    });
  }

  for (const e of activeManuals().filter((x) => x.manualId === 'shenxing')) {
    e.immuneAllDamage = true;
    e.optedOut = true;
    winners.delete(e.playerId);
    losers.delete(e.playerId);
    const p = playerMap[e.playerId];
    if (p.hp < p.maxHp) {
      deltas[e.playerId].hpDelta += 1;
      deltas[e.playerId].reasons.push('🏃 神行百變回 1 命');
    }
    manualEvents.push({
      playerId: e.playerId, playerName: e.playerName, manualId: 'shenxing', manual: MANUAL_MAP.shenxing,
      effectLog: '🏃 神行百變溜之大吉！免疫傷害並調息回復 1 條命！', flippedOutcome: true,
    });
  }

  for (const e of activeManuals().filter((x) => x.manualId === 'taiji')) {
    if (losers.has(e.playerId)) {
      e.immuneBaseDamage = true;
      const winList = [...winners].map((id) => entryMap[id]).filter(Boolean);
      winList.sort((a, b) => b.power - a.power);
      const target = winList[0];
      let msg = '🌀 太極以柔克剛！化解本回合落敗傷害！';
      if (target) {
        if (!target.immuneAllDamage && !target.immuneIndirect) {
          deltas[target.playerId].hpDelta -= 1;
          deltas[target.playerId].reasons.push(`🌀 遭${e.playerName}太極反彈 -1 命`);
          msg = `🌀 太極四兩撥千斤！自身免傷，並反彈 1 命傷害給 ${target.playerName}！`;
          playerMap[e.playerId].stats.reversals += 1;
        } else {
          msg = `🌀 太極化勁免傷！反彈遭 ${target.playerName} 護體擋下！`;
        }
      }
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: 'taiji', manual: MANUAL_MAP.taiji,
        effectLog: msg, flippedOutcome: true,
      });
    } else {
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: 'taiji', manual: MANUAL_MAP.taiji,
        effectLog: '🌀 太極氣定神閒，本回合未落敗無須化勁。', flippedOutcome: false,
      });
    }
  }

  // Priority 5: 基礎勝負獎懲 + 暴擊 / 奪令 / 回復 / 種符 / 虛招空城計
  const xianglongWin = activeManuals().some((x) => x.manualId === 'xianglong' && winners.has(x.playerId));
  const baseLossDamage = xianglongWin ? 2 : 1;

  // 一陽指：未勝時阻止他家拿本回合基本武林令；勝出則回 1 命
  let roundTokensBlocked = false;
  for (const e of activeManuals().filter((x) => x.manualId === 'yiyangzhi')) {
    if (!winners.has(e.playerId)) {
      roundTokensBlocked = true;
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: 'yiyangzhi', manual: MANUAL_MAP.yiyangzhi,
        effectLog: '☝️ 一陽指隔空點穴！定住全場贏家，本回合無人能領基本武林令！', flippedOutcome: true,
      });
    } else {
      const p = playerMap[e.playerId];
      if (p.hp < p.maxHp) {
        deltas[e.playerId].hpDelta += 1;
        deltas[e.playerId].reasons.push('☝️ 一陽指回 1 命');
      }
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: 'yiyangzhi', manual: MANUAL_MAP.yiyangzhi,
        effectLog: '☝️ 一陽指制勝兼護脈！拿令同時回復 1 條命！', flippedOutcome: false,
      });
    }
  }

  // 雙鬼相撞反噬傷害（逍遙派免傷）
  if (doubleJokerExplosion) {
    for (const jId of jokerIds) {
      const e = entryMap[jId];
      if (isWulin && e.factionId === 'xiaoyao') {
        deltas[jId].reasons.push('🌀 逍遙身法閃過雙鬼反噬');
      } else if (!e.immuneAllDamage) {
        deltas[jId].hpDelta -= 1;
        deltas[jId].reasons.push('💥 雙鬼相撞反噬 -1 命');
      }
    }
  }

  // 結算敗者扣命（非雙鬼自爆的敗者）
  for (const lId of losers) {
    const e = entryMap[lId];
    if (e.disqualified) continue; // already penalized by double joker explosion
    if (e.immuneAllDamage || e.immuneBaseDamage) {
      deltas[lId].reasons.push('🛡️ 護體閃避免扣命');
      continue;
    }
    deltas[lId].hpDelta -= baseLossDamage;
    deltas[lId].reasons.push(xianglongWin ? '🐉 遭降龍十八掌重創 -2 命' : '💔 對決落敗 -1 命');
  }

  // 結算勝者得分與額外秘笈／門派獎勵
  const feintBonuses = [];
  for (const wId of winners) {
    const e = entryMap[wId];
    const p = playerMap[wId];
    p.stats.wins += 1;

    if (!roundTokensBlocked) {
      deltas[wId].tokenDelta += 1;
      deltas[wId].reasons.push('🏅 勝出 +1 武林令');
    } else {
      deltas[wId].reasons.push('☝️ 遭一陽指點穴封令');
    }

    // 門派被動：明教執金球人勝 +1 令；丐幫出布勝抽 1 秘笈
    if (isWulin && e.factionId === 'mingjiao' && holder && holder.id === wId) {
      deltas[wId].tokenDelta += 1;
      deltas[wId].reasons.push('🟡 明教金球使 +1 令');
    }
    if (isWulin && e.factionId === 'beggar' && e.suit === 'paper') {
      const drawn = drawManualCards(state, p, 1, 5, rng);
      if (drawn > 0) {
        deltas[wId].cardsDrawn += drawn;
        deltas[wId].reasons.push('🐉 丐幫布勝抽 1 秘笈');
      }
    }

    // 獨孤九劍已勝額外 +1 令
    if (duguBonusTokenIds.has(wId)) {
      deltas[wId].tokenDelta += 1;
      deltas[wId].reasons.push('🗡️ 獨孤九劍破招 +1 令');
    }

    // 打狗棒法勝 +1 令
    if (!e.sealed && e.manualId === 'dagou') {
      deltas[wId].tokenDelta += 1;
      deltas[wId].reasons.push('🎋 打狗棒法 +1 令');
    }

    // 黯然銷魂掌殘血（1命）勝額外 +1 令
    if (!e.sealed && e.manualId === 'anran' && e.hpBefore === 1) {
      deltas[wId].tokenDelta += 1;
      deltas[wId].reasons.push('💔 黯然銷魂殘血暴奪 +1 令');
    }

    // 蛤蟆功執金球人勝額外 +1 令
    if (!e.sealed && e.manualId === 'hamagong' && holder && holder.id === wId) {
      deltas[wId].tokenDelta += 1;
      deltas[wId].reasons.push('🐸 蛤蟆功金球加冕 +1 令');
    }

    // 六脈神劍：勝出時對最高分對手 -1 命
    if (!e.sealed && e.manualId === 'liumai') {
      const opps = active.filter((o) => o.id !== wId).sort((a, b) => b.tokens - a.tokens || b.hp - a.hp);
      const target = opps[0];
      if (target) {
        const te = entryMap[target.id];
        if (!te.immuneAllDamage) {
          deltas[target.id].hpDelta -= 1;
          deltas[target.id].reasons.push(`⚡ 中${e.playerName}六脈劍氣 -1 命`);
          manualEvents.push({
            playerId: wId, playerName: e.playerName, manualId: 'liumai', manual: MANUAL_MAP.liumai,
            effectLog: `⚡ 六脈神劍隔空狙擊高分者 ${target.name}（-1 命）！`, flippedOutcome: true,
          });
        } else {
          manualEvents.push({
            playerId: wId, playerName: e.playerName, manualId: 'liumai', manual: MANUAL_MAP.liumai,
            effectLog: `⚡ 六脈劍氣射向 ${target.name}，但遭護體神功擋下！`, flippedOutcome: false,
          });
        }
      }
    }

    // 九陰白骨爪：勝出時撕毀敗者 1 張秘笈
    if (!e.sealed && e.manualId === 'jiuyin') {
      const loserWithManual = [...losers].map((id) => playerMap[id]).find((lp) => lp && lp.manualHand.length > 0);
      if (loserWithManual) {
        const idx = Math.floor(rng() * loserWithManual.manualHand.length);
        const [burned] = loserWithManual.manualHand.splice(idx, 1);
        state.manualDiscard.push(burned);
        deltas[loserWithManual.id].cardsBurned += 1;
        deltas[loserWithManual.id].reasons.push(`💀 秘笈遭九陰白骨爪撕毀`);
      }
    }

    // 北冥神功：勝出時偷最高分對手 1 枚武林令
    if (!e.sealed && e.manualId === 'beiming') {
      const opps = active.filter((o) => o.id !== wId && (o.tokens + deltas[o.id].tokenDelta) > 0)
        .sort((a, b) => (b.tokens + deltas[b.id].tokenDelta) - (a.tokens + deltas[a.id].tokenDelta));
      const target = opps[0];
      if (target) {
        deltas[target.id].tokenDelta -= 1;
        deltas[target.id].reasons.push(`🌊 遭${e.playerName}北冥神功偷令 -1`);
        deltas[wId].tokenDelta += 1;
        deltas[wId].reasons.push(`🌊 北冥偷走${target.name} 1 令`);
        manualEvents.push({
          playerId: wId, playerName: e.playerName, manualId: 'beiming', manual: MANUAL_MAP.beiming,
          effectLog: `🌊 北冥神功吸星奪令！硬生生從 ${target.name} 手中搶走 1 枚武林令！`, flippedOutcome: true,
        });
      } else {
        deltas[wId].tokenDelta += 1;
        const drawn = drawManualCards(state, p, 1, 5, rng);
        deltas[wId].cardsDrawn += drawn;
        deltas[wId].reasons.push('🌊 北冥聚氣 +1 令');
        manualEvents.push({
          playerId: wId, playerName: e.playerName, manualId: 'beiming', manual: MANUAL_MAP.beiming,
          effectLog: `🌊 對手身無餘令，北冥神功改聚天地真氣：+1 武林令${drawn > 0 ? '並抽 1 秘笈' : ''}！`, flippedOutcome: true,
        });
      }
    }

    // 🎭 虛招・空城計大成獎勵！（省下秘笈照樣贏！）
    if (manualsEnabled && e.isFeint) {
      p.stats.feintWins += 1;
      deltas[wId].tokenDelta += 1;
      const drawAmt = (isWulin && e.factionId === 'huashan') ? 2 : 1;
      const drawn = drawManualCards(state, p, drawAmt, 5, rng);
      deltas[wId].cardsDrawn += drawn;
      deltas[wId].reasons.push(`🎭 空城計勝出 +1 令${drawn > 0 ? `・抽${drawn}秘笈` : ''}`);
      feintBonuses.push({
        playerId: wId,
        playerName: e.playerName,
        drawn,
        extraToken: 1,
      });
    }
  }

  // 葵花寶典：不論勝負自損 1 命換 +2 武林令
  for (const e of activeManuals().filter((x) => x.manualId === 'kuihua')) {
    deltas[e.playerId].hpDelta -= 1;
    deltas[e.playerId].tokenDelta += 2;
    deltas[e.playerId].reasons.push('🌺 葵花自宮 -1 命・強奪 +2 令');
    manualEvents.push({
      playerId: e.playerId, playerName: e.playerName, manualId: 'kuihua', manual: MANUAL_MAP.kuihua,
      effectLog: '🌺 葵花寶典極速出手！自損 1 命換取強奪 +2 枚武林令！', flippedOutcome: true,
    });
  }

  // 生死符：不論勝負對本回合最高攻對手 -1 命
  for (const e of activeManuals().filter((x) => x.manualId === 'shengsifu')) {
    const opps = entries.filter((o) => o.playerId !== e.playerId).sort((a, b) => b.power - a.power);
    const target = opps[0];
    if (target) {
      if (!target.immuneAllDamage && !target.immuneIndirect) {
        deltas[target.playerId].hpDelta -= 1;
        deltas[target.playerId].reasons.push(`❄️ 中${e.playerName}生死符 -1 命`);
        manualEvents.push({
          playerId: e.playerId, playerName: e.playerName, manualId: 'shengsifu', manual: MANUAL_MAP.shengsifu,
          effectLog: `❄️ 生死符暗算得手！最強勁敵 ${target.playerName} 寒毒發作 -1 命！`, flippedOutcome: true,
        });
      } else {
        manualEvents.push({
          playerId: e.playerId, playerName: e.playerName, manualId: 'shengsifu', manual: MANUAL_MAP.shengsifu,
          effectLog: `❄️ 生死符射向 ${target.playerName}，但被護體真氣彈開！`, flippedOutcome: false,
        });
      }
    }
  }

  // 易筋經：回 1 命；殘血再 +1 令
  for (const e of activeManuals().filter((x) => x.manualId === 'yijin')) {
    const p = playerMap[e.playerId];
    deltas[e.playerId].hpDelta += 1;
    deltas[e.playerId].reasons.push('✨ 易筋經回 1 命');
    let msg = '✨ 易筋經洗髓調息，回復 1 條命！';
    if (e.hpBefore === 1) {
      deltas[e.playerId].tokenDelta += 1;
      deltas[e.playerId].reasons.push('✨ 殘血激發 +1 令');
      msg = '✨ 易筋經絕境逢生！殘血回復 1 命並額外 +1 武林令！';
    }
    manualEvents.push({
      playerId: e.playerId, playerName: e.playerName, manualId: 'yijin', manual: MANUAL_MAP.yijin,
      effectLog: msg, flippedOutcome: e.hpBefore === 1,
    });
  }

  // 吸星大法：本回合有任何其他玩家扣命 -> 回 1 命 + 抽 1 秘笈
  for (const e of activeManuals().filter((x) => x.manualId === 'xixing')) {
    const anyoneElseHurt = active.some((o) => o.id !== e.playerId && deltas[o.id].hpDelta < 0);
    if (anyoneElseHurt) {
      deltas[e.playerId].hpDelta += 1;
      const drawn = drawManualCards(state, playerMap[e.playerId], 1, 5, rng);
      deltas[e.playerId].cardsDrawn += drawn;
      deltas[e.playerId].reasons.push(`🕳️ 吸星回 1 命${drawn > 0 ? '・抽1秘笈' : ''}`);
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: 'xixing', manual: MANUAL_MAP.xixing,
        effectLog: `🕳️ 吸星大法趁亂吸氣！回復 1 條命${drawn > 0 ? '並補抽 1 張秘笈' : ''}！`, flippedOutcome: true,
      });
    } else {
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: 'xixing', manual: MANUAL_MAP.xixing,
        effectLog: '🕳️ 本回合無其他武者受傷，吸星大法無氣可吸。', flippedOutcome: false,
      });
    }
  }

  // 未觸發專屬結算事件、但有落敗的北冥／六脈補一筆溫和回報讓玩家知道已翻開
  for (const e of activeManuals()) {
    if ((e.manualId === 'liumai' || e.manualId === 'beiming') && !winners.has(e.playerId)) {
      manualEvents.push({
        playerId: e.playerId, playerName: e.playerName, manualId: e.manualId, manual: MANUAL_MAP[e.manualId],
        effectLog: `需本回合勝出方能催動【${MANUAL_MAP[e.manualId].name}】，可惜未能發威！`,
        flippedOutcome: false,
      });
    }
  }

  // === STAGE 3: 實際套用血量、武林令與破功奪令重生 (選 A 預設) ===
  const sortedWinners = [...winners]
    .map((id) => entryMap[id])
    .filter(Boolean)
    .sort((a, b) => b.power - a.power);
  const topKillerId = sortedWinners[0]?.playerId || null;

  for (const p of active) {
    const d = deltas[p.id];
    p.hp = Math.min(p.maxHp, p.hp + d.hpDelta);
    p.tokens = Math.max(0, p.tokens + d.tokenDelta);
  }

  // 檢查扣命歸零 (<= 0)
  for (const p of active) {
    const d = deltas[p.id];
    if (p.hp <= 0) {
      d.koTriggered = true;
      p.stats.koCount += 1;

      if (state.config.koRule === 'respawn') {
        // 選 A：破功奪令・原地復活（交 1 令給擊倒者，並立刻回復至 2 命繼續復仇！）
        const killerId = (topKillerId && topKillerId !== p.id) ? topKillerId : null;
        if (killerId) {
          const killer = playerMap[killerId];
          killer.stats.koDeals += 1;
          d.koBountyTo = killer.name;
          if (p.tokens > 0) {
            p.tokens -= 1;
            d.tokenDelta -= 1;
            killer.tokens += 1;
            deltas[killerId].tokenDelta += 1;
            deltas[killerId].reasons.push(`🏆 破功奪取${p.name} 1 令`);
            d.reasons.push(`💥 破功掉 1 令給${killer.name}・原地復活(2命)`);
          } else {
            killer.tokens += 1;
            deltas[killerId].tokenDelta += 1;
            deltas[killerId].reasons.push(`🏆 破功賞金 +1 令`);
            d.reasons.push(`💥 破功爆心・原地復活(2命)`);
          }
        } else {
          if (p.tokens > 0) {
            p.tokens -= 1;
            d.tokenDelta -= 1;
          }
          d.reasons.push('💥 走火入魔破功・原地復活(2命)');
        }
        p.hp = Math.min(2, p.maxHp);
      } else {
        // 經典淘汰制
        p.hp = 0;
        p.eliminated = true;
        d.eliminated = true;
        d.reasons.push('☠️ 命脈歸零・退場觀戰');
        if (topKillerId && topKillerId !== p.id) {
          playerMap[topKillerId].stats.koDeals += 1;
        }
      }
    }
    d.newHp = p.hp;
    d.newTokens = p.tokens;
  }

  // 回收本回合打出的拳牌與秘笈牌到棄牌堆
  for (const e of entries) {
    state.fistDiscard.push(e.rawCard);
    if (e.coverCard) state.manualDiscard.push(e.coverCard);
  }

  // 檢查是否有人登頂成為「青蛙武林盟主」
  const aliveNow = getActivePlayers(state);
  const reachedTarget = state.players.filter((p) => p.tokens >= state.config.targetTokens);
  let gameEnded = false;
  let winnerIds = [];

  if (reachedTarget.length > 0) {
    gameEnded = true;
    const maxTok = Math.max(...reachedTarget.map((p) => p.tokens));
    const tied = reachedTarget.filter((p) => p.tokens === maxTok);
    const maxH = Math.max(...tied.map((p) => p.hp));
    winnerIds = tied.filter((p) => p.hp === maxH).map((p) => p.id);
  } else if (state.config.koRule === 'eliminate' && aliveNow.length <= 1) {
    gameEnded = true;
    winnerIds = aliveNow.length === 1 ? [aliveNow[0].id] : [...winners];
  }

  // 霓虹蛙掌門精彩解說
  const anyReversal = manualEvents.some((ev) => ev.flippedOutcome);
  const anyKO = Object.values(deltas).some((d) => d.koTriggered);
  let frogMood = 'cheer';
  let frogLine = '呱哈哈！這回合拳風凌厲，勝負已分！';
  if (doubleJokerExplosion) {
    frogMood = 'shock';
    frogLine = '呱呀！！兩張蛙皇鬼牌正面相撞直接炸鍋啦！！';
  } else if (anyKO) {
    frogMood = 'hype';
    frogLine = state.config.koRule === 'respawn'
      ? '💥 有人破功爆心掉武林令啦！快喝口茶原地復活報仇！'
      : '☠️ 慘烈！有人命脈歸零退場啦！';
  } else if (anyReversal) {
    frogMood = 'shock';
    frogLine = '🐸 蛙靠！！原本以為穩贏，居然被金庸秘笈當場逆轉！！';
  } else if (feintBonuses.length > 0) {
    frogMood = 'smug';
    frogLine = `🎭 ${feintBonuses[0].playerName} 蓋「虛招」照樣贏！這波空城計把全場演慘啦！`;
  } else if (winners.size === 0) {
    frogMood = 'calm';
    frogLine = '棋逢敵手平手收場！下回合再來分高下！';
  }

  const finalSummary = Object.values(deltas);

  state.lastRoundResult = {
    round: state.round,
    stage1: stage1Snapshot,
    effectivePolarity,
    stage2: {
      reason: stage2Eval.tieReason,
      winners: [...winners],
      losers: [...losers],
      manualEvents,
      feintBonuses,
      cards: entries.map((e) => ({
        playerId: e.playerId,
        playerName: e.playerName,
        factionId: e.factionId,
        suit: e.suit,
        polarity: e.polarity,
        power: e.power,
        isJoker: e.isJoker,
        disqualified: e.disqualified,
        manualId: e.manualId,
        manual: e.manualId ? MANUAL_MAP[e.manualId] : null,
        isFeint: e.isFeint,
        sealed: e.sealed,
        isWinner: winners.has(e.playerId),
        isLoser: losers.has(e.playerId),
      })),
    },
    finalSummary,
    frogMood,
    frogLine,
    gameEnded,
    winnerIds,
  };

  state.history.push({
    round: state.round,
    winners: [...winners].map((id) => playerMap[id]?.name || id),
    reversals: manualEvents.filter((e) => e.flippedOutcome).map((e) => `${e.playerName}:${e.manual.name}`),
    frogLine,
  });
  if (state.history.length > 20) state.history.shift();

  state.winnerIds = winnerIds;
  state.phase = 'reveal';
  return state.lastRoundResult;
}

export function nextRound(state, rng = Math.random) {
  if (state.phase !== 'reveal') return state;
  if (state.lastRoundResult?.gameEnded) {
    state.phase = 'gameover';
    return state;
  }

  state.round += 1;
  state.submissions = {};
  state.jokerPickerId = null;
  state.jokerPreviewCards = null;
  state.goldBallPolarity = null;

  // 補滿手牌（拳牌永遠補至 5 張；秘笈若不足 2 張自動補 1 張，維持高頻心理博弈）
  for (const p of getActivePlayers(state)) {
    drawFistCards(state, p, 5, rng);
    if (isManualSystemActive(state) && p.manualHand.length < 2) {
      drawManualCards(state, p, 1, 5, rng);
    }
  }

  // 順時針交接「🟡 執金球人」給下一位存活武者
  const total = state.players.length;
  for (let step = 1; step <= total; step++) {
    const idx = (state.goldBallIndex + step) % total;
    if (!state.players[idx].eliminated) {
      state.goldBallIndex = idx;
      break;
    }
  }

  state.phase = 'goldball';
  return state;
}

// === AI 武者智慧決策 ===
export function pickAIGoldBallPolarity(state, player) {
  let yangScore = 0;
  let yinScore = 0;
  for (const c of player.fistHand) {
    if (c.isJoker) continue;
    if (c.polarity === 'yang') yangScore += c.power;
    else yinScore += c.power;
  }
  if (yangScore === yinScore) return Math.random() < 0.5 ? 'yang' : 'yin';
  return yangScore > yinScore ? 'yang' : 'yin';
}

export function pickAISelection(state, player, rng = Math.random) {
  const hand = player.fistHand;
  const pol = state.goldBallPolarity || 'yang';
  const style = player.aiStyle || 'balanced';

  // 評估每張拳牌分數
  const scoredFists = hand.map((c) => {
    let score = c.power * 2 + (c.polarity === pol ? 2.5 : 0) + rng() * 2;
    if (c.isJoker) score += (style === 'schemer' ? 5.5 : 3.5);
    if (player.factionId === 'shaolin' && c.suit === 'rock') score += 1.5;
    if (player.factionId === 'huashan' && c.suit === 'scissors') score += 1.5;
    if (player.factionId === 'wudang' && c.polarity === pol) score += 2;
    if (style === 'bold') score += c.power * 1.2;
    return { card: c, score };
  });
  scoredFists.sort((a, b) => b.score - a.score);
  const chosenFist = scoredFists[0].card;

  let coverUid = 'FEINT';
  if (isManualSystemActive(state) && player.manualHand.length > 0) {
    // 決定要出真秘笈還是虛招
    let playRealChance = 0.62;
    if (style === 'schemer') playRealChance = 0.48; // 更愛演空城計
    if (style === 'bold') playRealChance = 0.78;
    if (player.hp === 1) playRealChance = 0.92; // 殘血必保命或反殺
    if (player.tokens >= state.config.targetTokens - 1) playRealChance = 0.9; // 賽點衝刺

    if (rng() < playRealChance) {
      const scoredManuals = player.manualHand.map((m) => {
        const def = MANUAL_MAP[m.manualId];
        let s = 5 + rng() * 3;
        if (player.hp === 1 && def.category === 'defense') s += 8;
        if (player.hp === 1 && (m.manualId === 'anran' || m.manualId === 'yijin')) s += 9;
        if (m.manualId === 'kuihua' && player.hp === 1 && player.tokens < state.config.targetTokens - 2) s -= 6;
        if (m.manualId === 'kuihua' && player.tokens >= state.config.targetTokens - 2) s += 10;
        if (style === 'bold' && def.category === 'attack') s += 4;
        if (style === 'schemer' && (def.category === 'reverse' || def.category === 'trick')) s += 4;
        if (m.manualId === 'hamagong' && getGoldBallHolder(state)?.id === player.id) s += 6;
        return { card: m, score: s };
      });
      scoredManuals.sort((a, b) => b.score - a.score);
      coverUid = scoredManuals[0].card.uid;
    }
  }

  return { fistUid: chosenFist.uid, coverUid };
}

export function pickAIJokerChoice(state, player) {
  const pol = state.goldBallPolarity || 'yang';
  const others = Object.entries(state.jokerPreviewCards || {})
    .filter(([pid]) => pid !== player.id)
    .map(([, c]) => c);

  const oppSuits = [...new Set(others.map((c) => c.suit))];
  let chosenSuit = 'rock';
  if (oppSuits.length === 1) {
    chosenSuit = counterSuit(oppSuits[0]);
  } else if (oppSuits.length === 2) {
    // 找不會形成三拳且能贏多數人的拳種，或直接湊成三拳靠執金球人陰陽勝出！
    const [s1, s2] = oppSuits;
    const winSuit = suitBeats(s1, s2) ? s1 : s2;
    chosenSuit = winSuit;
  } else {
    chosenSuit = 'scissors';
  }
  return { suit: chosenSuit, polarity: pol };
}

// 讓系統自動替所有 AI 執行當前階段動作
export function stepAIActions(state, rng = Math.random) {
  let acted = false;
  if (state.phase === 'goldball') {
    const holder = getGoldBallHolder(state);
    if (holder && holder.isAI) {
      declareGoldBall(state, holder.id, pickAIGoldBallPolarity(state, holder));
      acted = true;
    }
  }
  if (state.phase === 'select') {
    const activeAIs = getActivePlayers(state).filter((p) => p.isAI && !state.submissions[p.id]);
    for (const ai of activeAIs) {
      if (state.phase !== 'select') break;
      const sel = pickAISelection(state, ai, rng);
      submitSelection(state, ai.id, sel, rng);
      acted = true;
    }
  }
  if (state.phase === 'joker_pick') {
    const picker = state.players.find((p) => p.id === state.jokerPickerId);
    if (picker && picker.isAI) {
      const choice = pickAIJokerChoice(state, picker);
      submitJokerChoice(state, picker.id, choice, rng);
      acted = true;
    }
  }
  return acted;
}

// 線上連線專用防作弊視角過濾器：確保每人只能看到自己的秘密手牌與已選牌
export function getPublicView(state, viewerId) {
  const holder = getGoldBallHolder(state);
  return {
    phase: state.phase,
    round: state.round,
    config: state.config,
    goldBallHolderId: holder ? holder.id : null,
    goldBallPolarity: state.goldBallPolarity,
    jokerPickerId: state.jokerPickerId,
    jokerPreviewCards: state.phase === 'joker_pick' ? state.jokerPreviewCards : null,
    fistDeckCount: state.fistDeck.length,
    manualDeckCount: state.manualDeck.length,
    players: state.players.map((p) => {
      const isMe = p.id === viewerId;
      return {
        id: p.id,
        name: p.name,
        isAI: p.isAI,
        aiStyle: p.aiStyle,
        isHost: p.isHost,
        connected: p.connected,
        factionId: p.factionId,
        hp: p.hp,
        maxHp: p.maxHp,
        tokens: p.tokens,
        eliminated: p.eliminated,
        fistCount: p.fistHand.length,
        manualCount: p.manualHand.length,
        hasSubmitted: Boolean(state.submissions[p.id]),
        fistHand: isMe ? p.fistHand : undefined,
        manualHand: isMe ? p.manualHand : undefined,
        mySelection: isMe && state.submissions[p.id]
          ? {
              fistCard: state.submissions[p.id].fistCard,
              coverCard: state.submissions[p.id].coverCard,
              isFeint: state.submissions[p.id].isFeint,
            }
          : undefined,
        stats: p.stats,
      };
    }),
    lastRoundResult: (state.phase === 'reveal' || state.phase === 'gameover') ? state.lastRoundResult : null,
    winnerIds: state.winnerIds,
    history: state.history.slice(-6),
  };
}
