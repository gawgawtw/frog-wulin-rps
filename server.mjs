#!/usr/bin/env node
// 《青蛙武林野球拳》零依賴本機全功能 HTTP + RFC 6455 WebSocket 多人連線伺服器
// 直接執行 `node server.mjs` 即可開房邀請區網 / 手機多人即時對戰！

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { FrogRoomController } from './src/room-manager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

// 輕量 RFC 6455 WebSocket 封裝（零外部套件！）
class SimpleWS {
  constructor(socket, meta) {
    this.socket = socket;
    this.meta = meta;
    this.closed = false;
    this.buf = Buffer.alloc(0);
    this.onMessage = null;
    this.onClose = null;

    socket.on('data', (chunk) => this._onData(chunk));
    socket.on('close', () => this._handleClose());
    socket.on('error', () => this._handleClose());
  }

  _handleClose() {
    if (this.closed) return;
    this.closed = true;
    if (this.onClose) this.onClose();
  }

  send(text) {
    if (this.closed || this.socket.destroyed) return;
    const payload = Buffer.from(text, 'utf8');
    const len = payload.length;
    let header;
    if (len < 126) {
      header = Buffer.from([0x81, len]);
    } else if (len < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x81;
      header[1] = 126;
      header.writeUInt16BE(len, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x81;
      header[1] = 127;
      header.writeBigUInt64BE(BigInt(len), 2);
    }
    this.socket.write(Buffer.concat([header, payload]));
  }

  _sendPong(payload) {
    if (this.closed || this.socket.destroyed) return;
    const header = Buffer.from([0x8a, payload.length & 0x7f]);
    this.socket.write(Buffer.concat([header, payload]));
  }

  _onData(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    while (this.buf.length >= 2) {
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this.buf.length < 4) return;
        payloadLen = this.buf.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this.buf.length < 10) return;
        payloadLen = Number(this.buf.readBigUInt64BE(2));
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (this.buf.length < offset + maskLen + payloadLen) return;

      const maskKey = masked ? this.buf.subarray(offset, offset + 4) : null;
      const payload = Buffer.from(this.buf.subarray(offset + maskLen, offset + maskLen + payloadLen));
      this.buf = this.buf.subarray(offset + maskLen + payloadLen);

      if (masked && maskKey) {
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= maskKey[i & 3];
        }
      }

      if (opcode === 0x8) {
        this.socket.end();
        this._handleClose();
        return;
      }
      if (opcode === 0x9) {
        this._sendPong(payload);
        continue;
      }
      if (opcode === 0x1 && this.onMessage) {
        this.onMessage(payload.toString('utf8'));
      }
    }
  }
}

// 房間快取 Map: roomCode -> { controller, clients: Set<SimpleWS> }
const rooms = new Map();

function getOrCreateRoom(roomCode) {
  let r = rooms.get(roomCode);
  if (!r) {
    r = {
      controller: new FrogRoomController(roomCode),
      clients: new Set(),
      lastActive: Date.now(),
    };
    rooms.set(roomCode, r);
  }
  r.lastActive = Date.now();
  return r;
}

function broadcastState(room) {
  for (const ws of room.clients) {
    const view = room.controller.getPublicViewFor(ws.meta.playerId);
    ws.send(JSON.stringify({ type: 'state', state: view }));
  }
}

function broadcastEvent(room, ev) {
  const txt = JSON.stringify(ev);
  for (const ws of room.clients) {
    ws.send(txt);
  }
}

// 定期清理超過 3 小時無人的舊房間
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms.entries()) {
    if (r.clients.size === 0 && now - r.lastActive > 3 * 3600 * 1000) {
      rooms.delete(code);
    }
  }
}, 600_000).unref();

function getLanUrl() {
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    for (const i of list || []) {
      if (i.family === 'IPv4' && !i.internal) {
        return `http://${i.address}:${PORT}`;
      }
    }
  }
  return null;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, game: '青蛙武林野球拳', engine: 'node-local', rooms: rooms.size, lanUrl: getLanUrl() }));
    return;
  }

  let filePath = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  const resolved = path.resolve(PUBLIC_DIR, `.${filePath}`);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    });
    fs.createReadStream(resolved).pipe(res);
  });
});

server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname !== '/ws') {
    socket.destroy();
    return;
  }

  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }

  const accept = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  socket.setNoDelay(true);
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  const roomCode = (url.searchParams.get('room') || 'FROG').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'FROG';
  const playerId = (url.searchParams.get('pid') || `p_${crypto.randomUUID().slice(0, 8)}`).slice(0, 32);
  const autoName = url.searchParams.get('name');
  const room = getOrCreateRoom(roomCode);
  const ws = new SimpleWS(socket, { roomCode, playerId });
  room.clients.add(ws);
  console.log(`[WS] 連線 room=${roomCode} pid=${playerId} name=${autoName || ''}`);

  ws.onMessage = (raw) => {
    room.lastActive = Date.now();
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: '無法解析訊息' }));
      return;
    }
    const out = room.controller.handleMessage(playerId, msg);
    if (out.error) {
      ws.send(JSON.stringify({ type: 'error', message: out.error }));
      return;
    }
    if (out.reply) ws.send(JSON.stringify(out.reply));
    if (out.event) broadcastEvent(room, out.event);
    if (out.broadcast) broadcastState(room);
  };

  ws.onClose = () => {
    room.clients.delete(ws);
    if (room.controller.handleDisconnect(playerId)) {
      broadcastState(room);
    }
  };

  // 若連線網址已附帶 name，立即自動入房並主動推送房間狀態與 QR Code 資訊
  if (autoName) {
    const out = room.controller.handleMessage(playerId, { type: 'join', name: autoName });
    if (out.error) {
      ws.send(JSON.stringify({ type: 'error', message: out.error }));
    } else if (out.broadcast) {
      broadcastState(room);
    }
  }

  if (head && head.length > 0) {
    ws._onData(head);
  }
});

server.listen(PORT, HOST, () => {
  const lanIps = [];
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    for (const i of list || []) {
      if (i.family === 'IPv4' && !i.internal) lanIps.push(i.address);
    }
  }
  console.log(`\n🐸 《青蛙武林野球拳》多人連線伺服器啟動成功！`);
  console.log(`   本機網址：http://127.0.0.1:${PORT}`);
  if (lanIps.length > 0) {
    console.log(`   同 Wi-Fi 手機連線：http://${lanIps[0]}:${PORT}`);
  }
  console.log(`   按下 Ctrl+C 即可停止伺服器\n`);
});
