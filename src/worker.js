// 《青蛙武林野球拳》Cloudflare Workers + Durable Objects (WebSocket Hibernation) 後端
import { DurableObject } from 'cloudflare:workers';
import { FrogRoomController } from './room-manager.js';

export class FrogRoomDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.controller = null;
    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_kv (
          k TEXT PRIMARY KEY,
          v TEXT NOT NULL
        )
      `);
    });
  }

  ensureController(roomCode) {
    if (this.controller) return this.controller;
    const rows = this.ctx.storage.sql
      .exec('SELECT v FROM room_kv WHERE k = ?', 'state')
      .toArray();
    const savedState = rows.length > 0 ? JSON.parse(rows[0].v) : null;
    const codeRows = this.ctx.storage.sql
      .exec('SELECT v FROM room_kv WHERE k = ?', 'roomCode')
      .toArray();
    const code = roomCode || (codeRows.length > 0 ? codeRows[0].v : 'FROG');
    if (roomCode && codeRows.length === 0) {
      this.ctx.storage.sql.exec(
        'INSERT OR REPLACE INTO room_kv (k, v) VALUES (?, ?)',
        'roomCode',
        code
      );
    }

    this.controller = new FrogRoomController(code, savedState, (stateObj) => {
      this.ctx.storage.sql.exec(
        'INSERT OR REPLACE INTO room_kv (k, v) VALUES (?, ?)',
        'state',
        JSON.stringify(stateObj)
      );
    });
    return this.controller;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const roomCode = (url.searchParams.get('room') || 'FROG').toUpperCase().slice(0, 6);
    const playerId = (url.searchParams.get('pid') || `p_${crypto.randomUUID().slice(0, 8)}`).slice(0, 32);
    const autoName = url.searchParams.get('name');

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 });
    }

    const ctrl = this.ensureController(roomCode);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // 使用 WebSocket Hibernation API 綁定玩家 ID
    this.ctx.acceptWebSocket(server, [playerId]);
    server.serializeAttachment({ playerId, roomCode });

    if (autoName) {
      const res = ctrl.handleMessage(playerId, { type: 'join', name: autoName });
      if (res.broadcast) this.broadcastState();
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  broadcastState() {
    const ctrl = this.ensureController();
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const meta = ws.deserializeAttachment() || {};
        const view = ctrl.getPublicViewFor(meta.playerId);
        ws.send(JSON.stringify({ type: 'state', state: view }));
      } catch {
        // ignore closed sockets
      }
    }
  }

  broadcastEvent(event) {
    const payload = JSON.stringify(event);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(payload);
      } catch {
        // ignore closed sockets
      }
    }
  }

  async webSocketMessage(ws, message) {
    const meta = ws.deserializeAttachment() || {};
    const ctrl = this.ensureController(meta.roomCode);
    let parsed;
    try {
      parsed = JSON.parse(typeof message === 'string' ? message : new TextDecoder().decode(message));
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: '無法解析訊息' }));
      return;
    }

    const res = ctrl.handleMessage(meta.playerId, parsed);
    if (res.error) {
      ws.send(JSON.stringify({ type: 'error', message: res.error }));
      return;
    }
    if (res.reply) {
      ws.send(JSON.stringify(res.reply));
    }
    if (res.event) {
      this.broadcastEvent(res.event);
    }
    if (res.broadcast) {
      this.broadcastState();
    }
  }

  async webSocketClose(ws) {
    const meta = ws.deserializeAttachment() || {};
    const ctrl = this.ensureController(meta.roomCode);
    if (ctrl.handleDisconnect(meta.playerId)) {
      this.broadcastState();
    }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // WebSocket 多人房間路由：/ws?room=ABCD&pid=...
    if (url.pathname === '/ws') {
      const roomCode = (url.searchParams.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (!roomCode) {
        return Response.json({ error: '缺少房號' }, { status: 400 });
      }
      const stub = env.FROG_ROOMS.getByName(`room-${roomCode}`);
      return stub.fetch(request);
    }

    // 健康檢查端點
    if (url.pathname === '/api/health') {
      return Response.json({ ok: true, game: '青蛙武林野球拳', engine: 'cloudflare-do' });
    }

    // 靜態資源服務 (public/)
    return env.ASSETS.fetch(request);
  },
};
