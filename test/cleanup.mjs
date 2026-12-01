/* Call internal tools (like deleteComp) via a peer MCP client. */
import { spawn } from 'node:child_process';

const CALL = process.argv[2] || 'deleteComp';
const rawArgs = process.argv[3];
const ARGS = rawArgs ? JSON.parse(rawArgs) : (CALL === 'deleteComp' ? { compositionName: 'Smoke_Precomp' } : {});

const server = spawn(process.execPath, ['server/index.mjs'], {
  cwd: process.cwd(),
  env: { ...process.env, AE_BRIDGE_PORT: '48760' },
  stdio: ['pipe', 'pipe', 'pipe']
});
let stderr = '';
server.stderr.on('data', (c) => { stderr += c; });
const pending = new Map();
let nextId = 1, buf = '';
server.stdout.on('data', (chunk) => {
  buf += chunk;
  let idx;
  while ((idx = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch (e) { continue; }
    if (msg.id !== undefined && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  }
});
function rpc(method, params) {
  return new Promise((resolve) => {
    const id = nextId++;
    pending.set(id, resolve);
    server.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(500);
await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'cleanup', version: '1' } });
const reply = await Promise.race([
  rpc('tools/call', { name: CALL, arguments: ARGS }),
  new Promise((r) => setTimeout(() => r(null), 10000))
]);
console.log(JSON.stringify(reply?.result || reply || { error: 'timeout' }, null, 2));
if (stderr) console.log('stderr:', stderr.slice(-500));
server.kill();
