import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const PORT = 18787;

function waitForMsg(ws, predicate, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      ws.removeEventListener('message', onMsg);
      reject(new Error('等待 WebSocket 訊息逾時'));
    }, timeoutMs);
    function onMsg(ev) {
      const msg = JSON.parse(ev.data);
      if (predicate(msg)) {
        clearTimeout(t);
        ws.removeEventListener('message', onMsg);
        resolve(msg);
      }
    }
    ws.addEventListener('message', onMsg);
  });
}

async function run() {
  console.log('🌐 啟動本機 WebSocket 伺服器進行真・多人連線整合測試...');
  const srv = spawn(process.execPath, [path.join(PROJECT_ROOT, 'server.mjs')], {
    env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  // 等待啟動
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('伺服器啟動逾時')), 5000);
    srv.stdout.on('data', (d) => {
      if (d.toString().includes('啟動成功')) {
        clearTimeout(t);
        resolve();
      }
    });
    srv.stderr.on('data', (d) => console.error('[SRV ERR]', d.toString()));
  });

  try {
    // 確認 HTTP 靜態與健康檢查端點
    const health = await fetch(`http://127.0.0.1:${PORT}/api/health`).then((r) => r.json());
    assert.equal(health.ok, true);
    assert.equal(health.game, '青蛙武林野球拳');
    console.log('  ✅ HTTP /api/health 與靜態服務正常');

    // 建立兩個真實 WebSocket 連線到房間 FROG
    const wsA = new WebSocket(`ws://127.0.0.1:${PORT}/ws?room=FROG&pid=hostA`);
    const wsB = new WebSocket(`ws://127.0.0.1:${PORT}/ws?room=FROG&pid=guestB`);

    await Promise.all([
      new Promise((res) => wsA.addEventListener('open', res, { once: true })),
      new Promise((res) => wsB.addEventListener('open', res, { once: true })),
    ]);

    let latestA = null;
    let latestB = null;
    wsA.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      if (m.type === 'state') latestA = m.state;
    });
    wsB.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      if (m.type === 'state') latestB = m.state;
    });

    // 兩人入房
    const pJoinA = waitForMsg(wsA, (m) => m.type === 'state' && m.state.players.length >= 1);
    wsA.send(JSON.stringify({ type: 'join', name: '房主蛙' }));
    await pJoinA;

    const pJoinB = waitForMsg(wsB, (m) => m.type === 'state' && m.state.players.length === 2);
    wsB.send(JSON.stringify({ type: 'join', name: '刺客蛙' }));
    await pJoinB;
    console.log('  ✅ 雙人 WebSocket 即時入房同步成功');

    // 房主調整秘笈規模至 12 張 + 新增 1 位 AI 補位
    const pCfg = waitForMsg(wsB, (m) => m.type === 'state' && m.state.config.manualCount === 12);
    wsA.send(JSON.stringify({ type: 'update_config', config: { manualCount: 12 } }));
    await pCfg;

    const pAI = waitForMsg(wsB, (m) => m.type === 'state' && m.state.players.length === 3);
    wsA.send(JSON.stringify({ type: 'add_ai' }));
    await pAI;
    console.log('  ✅ 房主手動調整 12 張秘笈規模與新增 AI 補位即時廣播通過');

    // 開戰！
    const pStartA = waitForMsg(wsA, (m) => m.type === 'state' && (m.state.phase === 'goldball' || m.state.phase === 'select'));
    const pStartB = waitForMsg(wsB, (m) => m.type === 'state' && (m.state.phase === 'goldball' || m.state.phase === 'select'));
    wsA.send(JSON.stringify({ type: 'start_game' }));
    await Promise.all([pStartA, pStartB]);

    // 防作弊隔離驗證：A 看不到 B 的手牌，B 看不到 A 的手牌
    assert.ok(latestA.players.find((p) => p.id === 'hostA').fistHand.length === 5);
    assert.equal(latestA.players.find((p) => p.id === 'guestB').fistHand, undefined);
    assert.ok(latestB.players.find((p) => p.id === 'guestB').fistHand.length === 5);
    assert.equal(latestB.players.find((p) => p.id === 'hostA').fistHand, undefined);
    console.log('  ✅ 線上對戰手牌防作弊隔離驗證通過');

    // 若執金球人是真人，宣告陰陽
    if (latestA.phase === 'goldball') {
      const holderWs = latestA.goldBallHolderId === 'hostA' ? wsA : wsB;
      const pSel = waitForMsg(wsA, (m) => m.type === 'state' && m.state.phase === 'select');
      holderWs.send(JSON.stringify({ type: 'declare_goldball', polarity: 'yang' }));
      await pSel;
    }

    // 兩人各自暗選拳牌 + 秘笈／虛招
    const meA = latestA.players.find((p) => p.id === 'hostA');
    const meB = latestB.players.find((p) => p.id === 'guestB');
    const pDone = waitForMsg(wsA, (m) => m.type === 'state' && (m.state.phase === 'reveal' || m.state.phase === 'joker_pick'));
    wsA.send(JSON.stringify({ type: 'submit_selection', fistUid: meA.fistHand[0].uid, coverUid: meA.manualHand[0]?.uid || 'FEINT' }));
    wsB.send(JSON.stringify({ type: 'submit_selection', fistUid: meB.fistHand[0].uid, coverUid: 'FEINT' }));
    await pDone;

    if (latestA.phase === 'joker_pick') {
      const jWs = latestA.jokerPickerId === 'hostA' ? wsA : wsB;
      const pRev = waitForMsg(wsA, (m) => m.type === 'state' && m.state.phase === 'reveal');
      jWs.send(JSON.stringify({ type: 'submit_joker', suit: 'rock', polarity: 'yang' }));
      await pRev;
    }

    assert.equal(latestA.phase, 'reveal');
    assert.ok(latestA.lastRoundResult, '應收到完整兩段式翻牌結算結果');
    console.log(`  ✅ 真・三人連線（2 真人 + 1 AI）完整回合結算通過：${latestA.lastRoundResult.stage2.reason}`);

    // 喊話表情廣播測試
    const pEmote = waitForMsg(wsB, (m) => m.type === 'emote' && m.playerId === 'hostA');
    wsA.send(JSON.stringify({ type: 'emote', text: '🐸 呱！亮招吧' }));
    await pEmote;
    console.log('  ✅ 即時喊話表情廣播通過');

    wsA.close();
    wsB.close();
    console.log('🎉 線上 WebSocket 多人房間整合測試 100% 通過！');
  } finally {
    srv.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error('❌ WebSocket 測試失敗:', err);
  process.exit(1);
});
