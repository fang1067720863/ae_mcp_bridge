/* Quick JSX channel diagnostic: ping -> getCompState -> createComp. */
import { spawn } from 'node:child_process';

const PORT = process.env.AE_BRIDGE_PORT || '48760';
const server = spawn(process.execPath, ['server/index.mjs'], {
  cwd: process.cwd(),
  env: { ...process.env, AE_BRIDGE_PORT: PORT },
  stdio: ['pipe', 'pipe', 'pipe']
});
let stderr = '';
server.stderr.on('data', (c) => { stderr += c; });

const pending = new Map();
let nextId = 1;
let buf = '';
server.stdout.on('data', (chunk) => {
  buf += chunk;
  let idx;
  while ((idx = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch (e) { continue; }
    if (msg.id !== undefined && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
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
await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'ae-diag', version: '1' } });
await sleep(100);

const calls = [
  ['ping', {}],
  ['getCompState', {}],
  ['createComp', { name: 'AE_Bridge_Diag_' + Date.now(), width: 1280, height: 720, fps: 25, duration: 5 }]
];
for (const [name, args] of calls) {
  const start = Date.now();
  const reply = await Promise.race([
    rpc('tools/call', { name, arguments: args }),
    new Promise((r) => setTimeout(() => r(null), 8000))
  ]);
  const ms = Date.now() - start;
  const text = reply?.result?.content?.[0]?.text || JSON.stringify(reply?.error || reply);
  console.log((reply ? 'OK  ' : 'TIME') + ' ' + name + ' (' + ms + 'ms) ' + text.slice(0, 300));
  if (name === 'createComp' && reply && !reply.result?.isError) {
    const comp = JSON.parse(text).name;
    await rpc('tools/call', { name: 'deleteComp', arguments: { compositionName: comp } });
  }
}
if (stderr) console.log('stderr:\n' + stderr.slice(-1000));
server.kill();
