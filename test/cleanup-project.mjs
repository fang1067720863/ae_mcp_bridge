/* Clean up smoke-test leftovers via MCP tools. */
import { spawn } from 'node:child_process';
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
async function tool(name, args) {
  const r = await Promise.race([rpc('tools/call', { name, arguments: args }), new Promise((x) => setTimeout(() => x(null), 15000))]);
  const t = r?.result?.content?.[0]?.text || '';
  return { isError: r?.result?.isError, text: t };
}
await new Promise((r) => setTimeout(r, 500));
await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'clean', version: '1' } });

const prefixes = ['Smoke_Adjustment', 'Smoke_Solid', '空 ', 'backgroundDefault'];
for (const p of prefixes) {
  const r = await tool('deleteFootageByName', { prefix: p });
  console.log('footage ' + p + ': ' + r.text);
}
for (let i = 0; i < 10; i++) {
  const r = await tool('deleteComp', { compositionName: 'Smoke_Precomp' });
  if (r.isError) { console.log('comp cleanup done'); break; }
  console.log('comp: ' + r.text);
}
// Remove the __Check__ layer from whatever comp it landed in
const r = await tool('deleteLayer', { layerName: '__Check__' });
console.log('check layer: ' + r.text);
server.kill();
