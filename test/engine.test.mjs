import assert from 'node:assert/strict';
import {
  MANUALS,
  MANUAL_MAP,
  FACTIONS,
  getDefaultEnabledManualIds,
} from '../public/shared/manuals.js';
import {
  createGameState,
  updateConfig,
  addPlayer,
  startGame,
  declareGoldBall,
  submitSelection,
  submitJokerChoice,
  nextRound,
  stepAIActions,
  getPublicView,
  getGoldBallHolder,
} from '../public/shared/engine.js';

function make2PlayerState(configOverrides = {}) {
  const s = createGameState({
    gameMode: 'wulin',
    manualCount: 24,
    enabledManualIds: MANUALS.map((m) => m.id),
    maxHp: 3,
    targetTokens: 5,
    koRule: 'respawn',
    ...configOverrides,
  });
  addPlayer(s, { id: 'p1', name: '郭靖蛙', factionId: 'shaolin', isHost: true });
  addPlayer(s, { id: 'p2', name: '楊過蛙', factionId: 'huashan' });
  startGame(s);
  s.goldBallIndex = 0; // p1 is 執金球人
  return s;
}

function forceHand(player, fistSpec, manualId = null) {
  const f = {
    uid: `test_f_${player.id}_${Math.random()}`,
    suit: fistSpec.suit,
    polarity: fistSpec.polarity || 'yang',
    power: fistSpec.power ?? 3,
    isJoker: fistSpec.suit === 'joker',
  };
  player.fistHand = [f, ...player.fistHand.slice(1)];
  let mUid = 'FEINT';
  if (manualId) {
    const m = { uid: `test_m_${player.id}_${manualId}`, manualId };
    player.manualHand = [m, ...player.manualHand.slice(1)];
    mUid = m.uid;
  }
  return { fistUid: f.uid, coverUid: mUid };
}

console.log('🧪 開始測試《青蛙武林野球拳》核心引擎...');

// 1. 檢查 24 種金庸秘笈資料完整性與動態規模選取
assert.equal(MANUALS.length, 24, '應有 24 種金庸秘笈');
assert.equal(FACTIONS.length, 6, '應有 6 大青蛙門派');
assert.equal(getDefaultEnabledManualIds(0).length, 0);
assert.equal(getDefaultEnabledManualIds(12).length, 12);
assert.equal(getDefaultEnabledManualIds(24).length, 24);
console.log('  ✅ 24 種金庸秘笈、6 大門派與規模過濾器通過');

// 2. 基礎猜拳 + 虛招空城計獎勵
{
  const s = make2PlayerState();
  declareGoldBall(s, 'p1', 'yang');
  const sel1 = forceHand(s.players[0], { suit: 'rock', polarity: 'yang', power: 3 }, null); // FEINT
  const sel2 = forceHand(s.players[1], { suit: 'scissors', polarity: 'yin', power: 3 }, null);
  submitSelection(s, 'p1', sel1);
  // Anti-cheat check before p2 submits
  const viewForP2 = getPublicView(s, 'p2');
  assert.equal(viewForP2.players[0].fistHand, undefined, '對手不應看到 p1 手牌');
  assert.equal(viewForP2.players[0].mySelection, undefined, '對手不應看到 p1 已蓋的牌');
  assert.equal(viewForP2.players[0].hasSubmitted, true, '對手只應看到已鎖定狀態');

  submitSelection(s, 'p2', sel2);
  assert.equal(s.phase, 'reveal');
  assert.deepEqual(s.lastRoundResult.stage2.winners, ['p1']);
  assert.equal(s.players[0].tokens, 2, '石頭贏剪刀 (+1) + 虛招空城計 (+1) = 2 令');
  assert.equal(s.players[1].hp, 2, 'p2 扣 1 命');
  console.log('  ✅ 基礎猜拳、防作弊視角與虛招空城計獎勵通過');
}

// 3. 斗轉星移：完全反轉勝負！
{
  const s = make2PlayerState();
  declareGoldBall(s, 'p1', 'yang');
  const sel1 = forceHand(s.players[0], { suit: 'rock', polarity: 'yang', power: 3 }, null);
  const sel2 = forceHand(s.players[1], { suit: 'scissors', polarity: 'yin', power: 3 }, 'douzhuan');
  submitSelection(s, 'p1', sel1);
  submitSelection(s, 'p2', sel2);
  assert.deepEqual(s.lastRoundResult.stage1.winners, ['p1'], '第一段亮拳暫定 p1 贏');
  assert.deepEqual(s.lastRoundResult.stage2.winners, ['p2'], '第二段斗轉星移逆轉成 p2 贏');
  assert.equal(s.players[0].hp, s.players[0].maxHp - 1, '原贏家 p1 被逆轉扣 1 命');
  assert.equal(s.players[1].tokens, 1, 'p2 逆轉 +1 令');
  console.log('  ✅ 斗轉星移兩段式勝負大逆轉通過');
}

// 4. 化功大法：封印對手斗轉星移！
{
  const s = make2PlayerState();
  declareGoldBall(s, 'p1', 'yang');
  const sel1 = forceHand(s.players[0], { suit: 'rock', polarity: 'yang', power: 3 }, 'huagong');
  const sel2 = forceHand(s.players[1], { suit: 'scissors', polarity: 'yin', power: 3 }, 'douzhuan');
  submitSelection(s, 'p1', sel1);
  submitSelection(s, 'p2', sel2);
  assert.deepEqual(s.lastRoundResult.stage2.winners, ['p1'], '化功大法封印斗轉星移，維持 p1 勝');
  console.log('  ✅ 化功大法優先封印他家秘笈通過');
}

// 5. 單鬼牌後發制人 vs 雙鬼相撞爆破
{
  const s = make2PlayerState();
  declareGoldBall(s, 'p1', 'yang');
  const sel1 = forceHand(s.players[0], { suit: 'joker', polarity: 'yang', power: 4 }, null);
  const sel2 = forceHand(s.players[1], { suit: 'scissors', polarity: 'yin', power: 3 }, null);
  submitSelection(s, 'p1', sel1);
  submitSelection(s, 'p2', sel2);
  assert.equal(s.phase, 'joker_pick', '單人出鬼牌應進入 joker_pick 後發選拳階段');
  assert.equal(s.jokerPickerId, 'p1');
  submitJokerChoice(s, 'p1', { suit: 'rock', polarity: 'yang' });
  assert.equal(s.phase, 'reveal');
  assert.deepEqual(s.lastRoundResult.stage2.winners, ['p1'], '鬼牌選石頭精準剋剪刀');

  const s2 = make2PlayerState();
  declareGoldBall(s2, 'p1', 'yang');
  const j1 = forceHand(s2.players[0], { suit: 'joker', polarity: 'yang', power: 4 }, null);
  const j2 = forceHand(s2.players[1], { suit: 'joker', polarity: 'yin', power: 4 }, null);
  submitSelection(s2, 'p1', j1);
  submitSelection(s2, 'p2', j2);
  assert.equal(s2.phase, 'reveal', '雙鬼相撞直接進入爆破結算');
  assert.equal(s2.lastRoundResult.stage1.doubleJokerExplosion, true);
  assert.equal(s2.players[0].hp, s2.players[0].maxHp - 1);
  assert.equal(s2.players[1].hp, s2.players[1].maxHp - 1);
  console.log('  ✅ 蛙皇鬼牌後發選拳與雙鬼相撞爆破通過');
}

// 6. 選 A 規則：破功奪令・原地復活（降龍十八掌重創 -2 命觸發破功！）
{
  const s = make2PlayerState({ maxHp: 3, koRule: 'respawn', targetTokens: 6 });
  s.players[1].hp = 2;
  s.players[1].tokens = 2;
  declareGoldBall(s, 'p1', 'yang');
  const sel1 = forceHand(s.players[0], { suit: 'rock', polarity: 'yang', power: 4 }, 'xianglong');
  const sel2 = forceHand(s.players[1], { suit: 'scissors', polarity: 'yin', power: 3 }, null);
  submitSelection(s, 'p1', sel1);
  submitSelection(s, 'p2', sel2);
  const d2 = s.lastRoundResult.finalSummary.find((d) => d.playerId === 'p2');
  assert.equal(d2.koTriggered, true, 'p2 應觸發破功');
  assert.equal(s.players[1].eliminated, false, '選 A 復活制不淘汰');
  assert.equal(s.players[1].hp, 2, '原地復活回 2 命');
  assert.equal(s.players[1].tokens, 1, '破功交出 1 枚武林令給擊倒者');
  assert.equal(s.players[0].tokens, 2, 'p1 獲得回合 +1 令 + 破功奪令 +1 令 = 2 令');
  console.log('  ✅ 選 A「破功奪令・原地復活」機制通過');
}

// 7. 蛤蟆功（執金球人攻擊力翻倍 + 額外 +1 令）與葵花寶典（自損 1 命強奪 +2 令）
{
  const s = make2PlayerState();
  declareGoldBall(s, 'p1', 'yang');
  const sel1 = forceHand(s.players[0], { suit: 'rock', polarity: 'yang', power: 4 }, 'hamagong');
  const sel2 = forceHand(s.players[1], { suit: 'rock', polarity: 'yang', power: 5 }, 'kuihua');
  submitSelection(s, 'p1', sel1);
  submitSelection(s, 'p2', sel2);
  // p1 has shaolin rock +1 => 5, hamagong x2 => 10 > 5 -> p1 wins!
  assert.deepEqual(s.lastRoundResult.stage2.winners, ['p1']);
  assert.equal(s.players[0].tokens, 2, 'p1 勝出 (+1) + 執金球人蛤蟆功加冕 (+1) = 2 令');
  assert.equal(s.players[1].tokens, 2, 'p2 雖敗但葵花寶典強奪 +2 令');
  console.log('  ✅ 蛤蟆功與葵花寶典結算通過');
}

// 8. 逐張驗證其餘所有 24 種金庸秘笈觸發無報錯
for (const m of MANUALS) {
  const s = make2PlayerState();
  declareGoldBall(s, 'p1', 'yang');
  const sel1 = forceHand(s.players[0], { suit: 'paper', polarity: 'yang', power: 3 }, m.id);
  const sel2 = forceHand(s.players[1], { suit: 'rock', polarity: 'yin', power: 4 }, 'jinzhong');
  submitSelection(s, 'p1', sel1);
  submitSelection(s, 'p2', sel2);
  assert.equal(s.phase, 'reveal', `秘笈 ${m.name} 結算失敗`);
}
console.log('  ✅ 全 24 種金庸武學秘笈逐張實戰結算零報錯通過');

// 9. 模擬 30 場完整 2~6 人（入門 & 進階 & 復活 & 淘汰）AI 自動對局壓力測試
let totalRoundsSimulated = 0;
for (let gameIdx = 0; gameIdx < 30; gameIdx++) {
  const nPlayers = 2 + (gameIdx % 5); // 2..6 players
  const mode = gameIdx % 4 === 0 ? 'beginner' : 'wulin';
  const koRule = gameIdx % 3 === 0 ? 'eliminate' : 'respawn';
  const manualCount = [0, 6, 12, 18, 24][gameIdx % 5];
  const s = createGameState({
    gameMode: mode,
    manualCount,
    maxHp: 3,
    targetTokens: 5,
    koRule,
  });
  for (let i = 0; i < nPlayers; i++) {
    addPlayer(s, { id: `ai_${i}`, name: `武蛙${i + 1}`, isAI: true });
  }
  startGame(s);
  let guard = 0;
  while (s.phase !== 'gameover' && guard < 120) {
    guard++;
    stepAIActions(s);
    if (s.phase === 'reveal') {
      totalRoundsSimulated++;
      nextRound(s);
    }
  }
  assert.equal(s.phase, 'gameover', `第 ${gameIdx + 1} 場模擬應順利分出盟主`);
  assert.ok(s.winnerIds.length >= 1, '必有至少 1 位盟主');
}
console.log(`  ✅ 30 場完整 2～6 人全自動模擬對局通過（共結算 ${totalRoundsSimulated} 回合，零異常！）`);
console.log('🎉 全部引擎單元測試 100% 通過！');
