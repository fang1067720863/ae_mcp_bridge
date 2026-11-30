/* End-to-end check: MCP stdio -> WebSocket -> mock CEP -> back. */
import { spawn } from 'node:child_process';

const PORT = '48761';
const env = { ...process.env, AE_BRIDGE_PORT: PORT };
const server = spawn(process.execPath, ['server/index.mjs'], { cwd: process.cwd(), env, stdio: ['pipe', 'pipe', 'pipe'] });
let serverOut = '', mockOut = '', serverErr = '';
server.stdout.on('data', (c) => { serverOut += c; });
server.stderr.on('data', (c) => { serverErr += c; });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(400);
const mock = spawn(process.execPath, ['test/mock-cep.mjs'], { cwd: process.cwd(), env, stdio: ['ignore', 'pipe', 'pipe'] });
mock.stdout.on('data', (c) => { mockOut += c; });
mock.stderr.on('data', (c) => { process.stderr.write('[mock] ' + c); });
await sleep(400);

const requests = [
  { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1' } } },
  { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
  { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'aeBridgeStatus', arguments: {} } },
  { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'getCompState', arguments: {} } }
];
for (const req of requests) server.stdin.write(JSON.stringify(req) + '\n');

await sleep(900);
const results = serverOut.split('\n').filter(Boolean).map((l) => JSON.parse(l));
const byId = new Map(results.map((r) => [r.id, r]));
const fail = (msg) => { console.error('FAIL: ' + msg); console.error('server stderr:\n' + serverErr); console.error('mock stdout:\n' + mockOut); process.exitCode = 1; };

if (!byId.get(1)?.result?.serverInfo?.name) fail('initialize response missing');
if (!byId.get(2)?.result?.tools?.length) fail('tools/list empty');
if (!byId.get(3)?.result?.content?.[0]?.text) fail('aeBridgeStatus response missing');
const comp = byId.get(4)?.result?.content?.[0]?.text;
if (!comp || !comp.includes('Mock Comp')) fail('getCompState did not round-trip through mock CEP');

if (!process.exitCode) console.log('PASS: MCP -> WS -> CEP -> JSX response path verified (mock)');
server.kill();
mock.kill();
