// UDP → WebSocket 轻量代理（多页面多会话）
// 用法：
//   1) npm i ws
//   2) 在命令行中进入项目目录执行: node udp-bridge.js
//   前端连接 ws://$(location.host)/page/{1..5} ，每个连接独立主/备/限频

const dgram = require('dgram');
const WebSocket = require('ws');

// 设备与协议（第1页：主/备）
const DEFAULT_PRIMARY = { host: '169.254.93.x', port: 9995 };
const DEFAULT_BACKUP  = { host: '169.254.39.x',  port: 9995 };

// 每个页面的主/备设备静态配置（可在此处统一管理）
// 如需调整，只改这里即可；未列出的页码将使用 DEFAULT_PRIMARY/DEFAULT_BACKUP
const PAGE_DEVICES = {
  '1': { primary: { host: '169.254.93.x', port: 9995 }, backup: { host: '169.254.39.x',  port: 9995 } },
  '2': { primary: { host: '169.254.93.x', port: 9995 }, backup: { host: '169.254.39.x',  port: 9995 } },
  '3': { primary: { host: '169.254.93.x', port: 9995 }, backup: { host: '169.254.39.x',  port: 9995 } },
  '4': { primary: { host: '169.254.93.x', port: 9995 }, backup: { host: '169.254.39.x',  port: 9995 } },
  '5': { primary: { host: '169.254.93.x', port: 9995 }, backup: { host: '169.254.39.x',  port: 9995 } }
};
const OPS_RX = 'getAllPhyVolumeDbRx';
const OPS_TX = 'getAllPhyVolumeDbTx';

class RateLimiter {
  constructor(maxPerSec = 5) {
    this.capacity = maxPerSec;
    this.tokens = maxPerSec;
    setInterval(() => { this.tokens = this.capacity; }, 1000);
  }
  tryConsume() {
    if (this.tokens <= 0) return false;
    this.tokens -= 1;
    return true;
  }
}

function udpRequestOnce(socket, host, port, payload, timeoutMs = 1000) {
  return new Promise((resolve, reject) => {
    const onMessage = (msg) => { cleanup(); resolve(msg.toString('utf8')); };
    const onError = (err) => { cleanup(); reject(err); };
    const timer = setTimeout(() => { cleanup(); reject(new Error('udp timeout')); }, timeoutMs);
    function cleanup() {
      clearTimeout(timer);
      socket.off('message', onMessage);
      socket.off('error', onError);
    }
    socket.once('message', onMessage);
    socket.once('error', onError);
    socket.send(Buffer.from(JSON.stringify(payload)), port, host);
  });
}

async function fetchChunk(socket, limiter, ops, idStart = '0', device = PRIMARY) {
  if (!limiter.tryConsume()) return { ok: false, levels: [], idNext: null, throttled: true };
  const payload = { ops, idStart: String(idStart) };
  const text = await udpRequestOnce(socket, device.host, device.port, payload).catch(() => null);
  if (!text) return { ok: false, levels: [], idNext: null };
  let data; try { data = JSON.parse(text); } catch { return { ok: false, levels: [], idNext: null }; }
  const arr = Array.isArray(data.arr) ? data.arr : [];
  const start = Number(data.idStart ?? idStart) || 0;
  const idNext = data.idNext ?? null;
  const levels = arr.map((v, i) => ({
    channelId: start + i + 1,
    lufs: v === '-inf' ? -60 : Number(v)
  })).filter(x => Number.isFinite(x.lufs));
  return { ok: true, levels, idNext };
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function streamAllPages(ws, socket, limPri, limBak, ops, domain, cancelRef, state) {
  while (!cancelRef.cancelled) {
    let idStart = '0';
    for (let i = 0; i < 50 && !cancelRef.cancelled; i++) {
      const activeDev = state.active === 'primary' ? state.primary : state.backup;
      const limiter   = state.active === 'primary' ? limPri   : limBak;
      const before = Date.now();
      const { ok, levels, idNext, throttled } = await fetchChunk(socket, limiter, ops, idStart, activeDev);
      if (throttled) { await sleep(50); i--; continue; }
      if (ok) {
        state.lastOk[state.active] = Date.now();
        state.missStreak[state.active] = 0;
        if (levels.length) {
          try { ws.send(JSON.stringify({ type: 'levels-delta', domain, levels })); } catch {}
        }
      } else {
        state.missStreak[state.active] = (state.missStreak[state.active] || 0) + 1;
      }
      // 若当前激活设备长时间无有效响应，且连续失败达到阈值，则切换
      const last = state.lastOk[state.active] || 0;
      const misses = state.missStreak[state.active] || 0;
      if (Date.now() - last > state.failoverMs && misses >= state.failoverMisses) {
        state.active = (state.active === 'primary') ? 'backup' : 'primary';
      }
      if (!idNext) break;
      idStart = idNext;
    }

    // 当处于备机时，定期探测主机是否恢复
    if (state.active === 'backup' && Date.now() - (state.lastProbePrimary || 0) > state.probeMs) {
      state.lastProbePrimary = Date.now();
      const probe = await fetchChunk(socket, limPri, ops, '0', state.primary);
      if (probe.ok) {
        state.lastOk.primary = Date.now();
        if (state.revertToPrimary) state.active = 'primary';
      }
    }

    // await sleep(1); // 缩短间隔以提高刷新频率
  }
}

const wss = new WebSocket.Server({ port: 52097 });
wss.on('connection', (ws, req) => {
  const match = /\/page\/(\d+)/.exec(req.url || '');
  if (!match) { ws.close(); return; }
  const pageId = match[1];

  // 为输入与输出分别使用独立的 UDP 套接字，避免响应被抢占
  const udpRx = dgram.createSocket('udp4');
  const udpTx = dgram.createSocket('udp4');
  // 分别为输入与输出配置独立的限速器，并提升频率（每域各 20 次/秒）
  const limPriRx = new RateLimiter(20);
  const limBakRx = new RateLimiter(20);
  const limPriTx = new RateLimiter(20);
  const limBakTx = new RateLimiter(20);
  const cancelRef = { cancelled: false };
  const state = {
    active: 'primary',
    primary: { ...DEFAULT_PRIMARY },
    backup:  { ...DEFAULT_BACKUP },
    lastOk: { primary: 0, backup: 0 },
    missStreak: { primary: 0, backup: 0 },
    failoverMs: 8000,
    failoverMisses: 8,
    probeMs: 2000,
    revertToPrimary: true
  };

  // 应用每页静态配置
  if (PAGE_DEVICES[pageId]) {
    state.primary = { ...PAGE_DEVICES[pageId].primary };
    state.backup  = { ...PAGE_DEVICES[pageId].backup };
  }

  ws.on('close', () => {
    cancelRef.cancelled = true;
    try { udpRx.close(); } catch {}
    try { udpTx.close(); } catch {}
  });
  // 现已改为仅使用服务端静态配置（PAGE_DEVICES），忽略来自前端的配置

  // 连续流式推送：每拿到一页就发一次
  streamAllPages(ws, udpRx, limPriRx, limBakRx, OPS_RX, 'inputs', cancelRef, state);
  streamAllPages(ws, udpTx, limPriTx, limBakTx, OPS_TX, 'outputs', cancelRef, state);
});
