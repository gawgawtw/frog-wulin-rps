import assert from 'node:assert/strict';
import { FrogRoomController } from '../src/room-manager.js';

console.log('🧪 測試 FrogRoomController 多人房間協定（Cloudflare DO & Node 共用）...');

let persistedCount = 0;
const ctrl = new FrogRoomController('FROG', null, () => { persistedCount++; });

// 1. 兩人加入 + 房主改秘笈規模為 12 張 + 加 1 AI
assert.equal(ctrl.handleMessage('hostA', { type: 'join', name: '房主蛙' }).broadcast, true);
assert.equal(ctrl.handleMessage('guestB', { type: 'join', name: '刺客蛙' }).broadcast, true);
assert.ok(ctrl.handleMessage('guestB', { type: 'update_config', config: { manualCount: 12 } }).error, '非房主不可改規則');
assert.equal(ctrl.handleMessage('hostA', { type: 'update_config', config: { manualCount: 12 } }).broadcast, true);
assert.equal(ctrl.handleMessage('guestB', { type: 'set_faction', factionId: 'mingjiao' }).broadcast, true);
assert.equal(ctrl.handleMessage('hostA', { type: 'add_ai' }).broadcast, true);
assert.equal(ctrl.state.players.length, 3);
assert.equal(ctrl.state.config.manualCount, 12);

// 2. 開戰與防作弊視角驗證
assert.equal(ctrl.handleMessage('hostA', { type: 'start_game' }).broadcast, true);
const viewA = ctrl.getPublicViewFor('hostA');
const viewB = ctrl.getPublicViewFor('guestB');
assert.equal(viewA.players.find((p) => p.id === 'hostA').fistHand.length, 5);
assert.equal(viewA.players.find((p) => p.id === 'guestB').fistHand, undefined);
assert.equal(viewB.players.find((p) => p.id === 'guestB').fistHand.length, 5);
assert.equal(viewB.players.find((p) => p.id === 'hostA').fistHand, undefined);

// 3. 完整走完一回合（含執金球人、暗置、鬼牌後發、結算、下一回合）
if (ctrl.state.phase === 'goldball') {
  const holderId = ctrl.getPublicViewFor('hostA').goldBallHolderId;
  assert.equal(ctrl.handleMessage(holderId, { type: 'declare_goldball', polarity: 'yin' }).broadcast, true);
}
const va2 = ctrl.getPublicViewFor('hostA');
const vb2 = ctrl.getPublicViewFor('guestB');
const meA = va2.players.find((p) => p.id === 'hostA');
const meB = vb2.players.find((p) => p.id === 'guestB');
assert.equal(ctrl.handleMessage('hostA', { type: 'submit_selection', fistUid: meA.fistHand[0].uid, coverUid: meA.manualHand[0]?.uid || 'FEINT' }).broadcast, true);
assert.equal(ctrl.handleMessage('guestB', { type: 'submit_selection', fistUid: meB.fistHand[0].uid, coverUid: 'FEINT' }).broadcast, true);

if (ctrl.state.phase === 'joker_pick') {
  const picker = ctrl.state.jokerPickerId;
  assert.equal(ctrl.handleMessage(picker, { type: 'submit_joker', suit: 'scissors', polarity: 'yin' }).broadcast, true);
}

assert.equal(ctrl.state.phase, 'reveal');
assert.ok(ctrl.getPublicViewFor('hostA').lastRoundResult, '結算期應廣播兩段式結果');

// 4. 喊話表情 & 斷線重連 & 下一回合
const em = ctrl.handleMessage('hostA', { type: 'emote', text: '🐸 呱！亮招吧' });
assert.equal(em.event.type, 'emote');
assert.equal(ctrl.handleDisconnect('guestB'), true);
assert.equal(ctrl.state.players.find((p) => p.id === 'guestB').connected, false);
assert.equal(ctrl.handleMessage('guestB', { type: 'join', name: '刺客蛙' }).broadcast, true);
assert.equal(ctrl.state.players.find((p) => p.id === 'guestB').connected, true);
assert.equal(ctrl.handleMessage('hostA', { type: 'next_round' }).broadcast, true);
assert.ok(persistedCount >= 8, '持久化回呼應持續觸發');

console.log(`  ✅ 多人房間控制器（入房/權限/防作弊/結算/喊話/斷線重連/持久化 ${persistedCount} 次）全部通過！`);
