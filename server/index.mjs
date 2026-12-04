import { readFileSync, unlinkSync, existsSync } from 'node:fs';
import { TOOLS, TOOL_NAMES } from './tools.mjs';
import { createWsServer, connectWs } from './ws.mjs';

const HOST = process.env.AE_BRIDGE_HOST || '127.0.0.1';
const PORT = parseInt(process.env.AE_BRIDGE_PORT || '48760', 10);
const TIMEOUT_MS = 90000;
const VERSION = '1.0.0';

const clients = new Map();
const pending = new Map();
let nextId = 1;
let mode = 'starting';
let upstream = null;

function log(...parts) {
  process.stderr.write('[ae-bridge] ' + parts.join(' ') + '\n');
}
function sendJson(conn, obj) {
  if (conn) { try { conn.send(JSON.stringify(obj)); } catch (e) { log('send failed', e.message); } }
}
function normalizeHost(host) {
  return ['AEFT', 'PPRO', 'RESOLVE'].includes(host) ? host : 'AEFT';
}
function settle(msg) {
  const p = pending.get(msg.id);
  if (!p) return;
  clearTimeout(p.timer);
  pending.delete(msg.id);
  const { id, type, tool, input, ...result } = msg;
  p.resolve(result);
}
function request(conn, payload) {
  return new Promise((resolve) => {
    const id = nextId++;
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve({ ok: false, error: 'Timed out waiting for After Effects (90s)' });
    }, TIMEOUT_MS);
    pending.set(id, { resolve, timer });
    sendJson(conn, { ...payload, id });
  });
}

function register(conn, host, meta) {
  if (clients.has(host) && clients.get(host).conn !== conn) {
    sendJson(conn, { type: 'rejected', reason: 'After Effects already has an AE Bridge connected' });
    conn.close();
    return;
  }
  clients.set(host, { conn, meta });
  sendJson(conn, { type: 'welcome', clients: ['CodeBuddy'], server: VERSION, hosts: ['AEFT'] });
  log('AE panel registered:', host, meta.bridgeVersion || '');
}

function onConnection(conn, text) {
  if (text === null) {
    for (const [host, rec] of clients) if (rec.conn === conn) clients.delete(host);
    return;
  }
  let msg;
  try { msg = JSON.parse(text); } catch (e) { return; }

  if (msg.type === 'hello') {
    register(conn, normalizeHost(msg.host), msg);
    return;
  }
  if (msg.type === 'result' || (msg.id !== undefined && msg.ok !== undefined)) {
    settle(msg);
    return;
  }
  if (msg.type === 'call' && mode === 'primary') {
    callTool(msg.tool, msg.input || {}).then((res) => sendJson(conn, { type: 'result', id: msg.id, ...res }));
    return;
  }
  if (msg.id !== undefined && msg.tool) {
    callTool(msg.tool, msg.input || {}).then((res) => sendJson(conn, { id: msg.id, ...res }));
  }
}

async function callTool(tool, input = {}) {
  if (tool === 'aeBridgeStatus') {
    return {
      ok: true,
      data: {
        mode,
        port: PORT,
        connectedHosts: [...clients.keys()],
        toolCount: TOOL_NAMES.length,
        version: VERSION
      }
    };
  }
  if (mode === 'peer') {
    if (!upstream) return { ok: false, error: 'Bridge upstream is not connected' };
    return request(upstream, { type: 'call', tool, input });
  }
  if (mode !== 'primary') return { ok: false, error: 'Bridge listener is not running' };
  const rec = clients.get('AEFT') || clients.values().next().value;
  if (!rec) {
    return { ok: false, error: 'AE 桥接面板未连接：请在 AE 中打开 AE Bridge 面板，并确认端口 ' + PORT + ' 一致' };
  }
  return request(rec.conn, { tool, input });
}

async function toContent(res) {
  const data = res.ok ? (res.data ?? {}) : { error: res.error };
  const content = [{ type: 'text', text: JSON.stringify(data) }];
  if (res.ok && res.data && typeof res.data.path === 'string') {
    const p = res.data.path;
    let base64 = '';
    for (let attempt = 0; attempt < 5 && !base64; attempt++) {
      try {
        if (existsSync(p) && readFileSync(p).length > 0) base64 = readFileSync(p).toString('base64');
      } catch (e) {
        if (attempt === 4) log('toContent image read failed: ' + p + ' -> ' + e.message);
      }
      if (!base64) await new Promise((r) => setTimeout(r, 100));
    }
    if (base64) {
      content.push({ type: 'image', data: base64, mimeType: res.data.mimeType || 'image/png' });
      delete data.imageBase64;
      if (res.data.tempFile) {
        delete data.path;
        delete data.tempFile;
        try { unlinkSync(p); } catch (e) {}
      }
      content[0].text = JSON.stringify(data);
    }
  }
  return { content, isError: !res.ok };
}

async function connectUpstream() {
  try {
    upstream = await connectWs({
      host: HOST,
      port: PORT,
      onMessage: (text) => onConnection(null, text),
      onClose: () => { upstream = null; setTimeout(connectUpstream, 800); }
    });
    sendJson(upstream, { type: 'peer', client: 'CodeBuddy' });
    log('connected to upstream bridge as peer');
  } catch (e) {
    setTimeout(connectUpstream, 1500);
  }
}

async function startBridge() {
  try {
    await createWsServer({ host: HOST, port: PORT, onConnection });
    mode = 'primary';
    log('bridge listening on ws://' + HOST + ':' + PORT);
  } catch (e) {
    if (e.code !== 'EADDRINUSE') {
      mode = 'offline';
      log('bridge listen failed:', e.message);
      return;
    }
    mode = 'peer';
    log('port ' + PORT + ' in use, starting as peer');
    await connectUpstream();
  }
}

async function startMcp() {
  let sdk = null;
  try {
    const [srv, trans, types] = await Promise.all([
      import('@modelcontextprotocol/sdk/server/index.js'),
      import('@modelcontextprotocol/sdk/server/stdio.js'),
      import('@modelcontextprotocol/sdk/types.js')
    ]);
    sdk = { Server: srv.Server, StdioServerTransport: trans.StdioServerTransport, types };
  } catch (e) {
    log('MCP SDK not found; using built-in stdio JSON-RPC (wire compatible)');
  }

  if (sdk) {
    const server = new sdk.Server(
      { name: 'ae-bridge', version: VERSION },
      { capabilities: { tools: {} } }
    );
    server.setRequestHandler(sdk.types.ListToolsRequestSchema, async () => ({ tools: TOOLS }));
    server.setRequestHandler(sdk.types.CallToolRequestSchema, async (req) => {
      const result = await callTool(req.params.name, req.params.arguments || {});
      return await toContent(result);
    });
    await server.connect(new sdk.StdioServerTransport());
    log('MCP server ready (SDK, stdio)');
    return;
  }

  const write = (obj) => process.stdout.write(JSON.stringify(obj) + '\n');
  let buf = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    buf += chunk;
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch (e) { continue; }
      if (msg.id === undefined || !msg.method) continue;
      let result;
      switch (msg.method) {
        case 'initialize':
          result = {
            protocolVersion: (msg.params && msg.params.protocolVersion) || '2024-11-05',
            capabilities: { tools: {} },
            serverInfo: { name: 'ae-bridge', version: VERSION }
          };
          break;
        case 'tools/list':
          result = { tools: TOOLS };
          break;
        case 'tools/call':
          result = await toContent(await callTool(msg.params.name, msg.params.arguments || {}));
          break;
        case 'ping':
          result = {};
          break;
        default:
          write({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: 'Method not found: ' + msg.method } });
          continue;
      }
      write({ jsonrpc: '2.0', id: msg.id, result });
    }
  }
}

await startBridge();
await startMcp();
