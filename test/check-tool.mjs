import { spawn } from 'node:child_process';
const TOOL = 'addShapeEx';
const server = spawn(process.execPath, ['server/index.mjs'], {
  cwd: process.cwd(), env: { ...process.env, AE_BRIDGE_PORT: '48760' },
  stdio: ['pipe', 'pipe', 'pipe']
});
const pending = new Map(); let nextId = 1, buf = '';
server.stdout.on('data', (c) => {
  buf += c; let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
    if (!line) continue;
    try { const m = JSON.parse(line); if (m.id !== undefined && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } } catch (e) {}
  }
});
function rpc(method, params) { return new Promise((r) => { const id = nextId++; pending.set(id, r); server.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); }); }
await new Promise((r) => setTimeout(r, 500));
await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'check', version: '1' } });
const reply = await Promise.race([
  rpc('tools/call', { name: TOOL, arguments: { name: '__Check__', shapes: [{ type: 'rect', size: [10, 10] }] } }),
  new Promise((r) => setTimeout(() => r(null), 8000))
]);
console.log(JSON.stringify(reply?.result || reply, null, 2));
server.kill();
