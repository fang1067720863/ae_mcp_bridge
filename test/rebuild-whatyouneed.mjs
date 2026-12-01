/* Rebuild WhatYouNeed via MCP tools (peer client).
 * Reads test/whatyouneed.json + test/shapes2.json, calls MCP tools in order. */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const src = JSON.parse(readFileSync('test/whatyouneed.json', 'utf8'));
const shapes = JSON.parse(readFileSync('test/shapes2.json', 'utf8'));
const TARGET = 'WhatYouNeed_MCP';

const server = spawn(process.execPath, ['server/index.mjs'], {
  cwd: process.cwd(), env: { ...process.env, AE_BRIDGE_PORT: '48760' },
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
async function tool(name, args) {
  const reply = await Promise.race([
    rpc('tools/call', { name, arguments: args }),
    new Promise((r) => setTimeout(() => r(null), 20000))
  ]);
  if (!reply) throw new Error('timeout: ' + name);
  const res = reply.result;
  if (res?.isError) throw new Error(name + ': ' + (res.content?.[0]?.text || 'unknown'));
  return res?.content?.[0]?.text || '';
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(500);
await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'rebuild', version: '1' } });

let paths = {};
try {
  const pathResult = JSON.parse(await tool('getShapePaths', { compositionName: 'WhatYouNeed' }));
  paths = pathResult.layers || {};
  console.log('Shape paths: ' + Object.keys(paths).length + ' layers');
} catch (e) {
  console.log('  WARN getShapePaths: ' + e.message);
}

try {
  await tool('deleteComp', { compositionName: TARGET });
  console.log('Removed existing ' + TARGET);
} catch (e) {
  if (!/not found/i.test(e.message)) console.log('  WARN deleteComp: ' + e.message);
}

console.log('Creating comp ' + TARGET + ' ' + src.comp.width + 'x' + src.comp.height + ' ' + src.comp.fps + 'fps ' + src.comp.duration + 's');
await tool('createComp', { name: TARGET, width: src.comp.width, height: src.comp.height, fps: src.comp.fps, duration: src.comp.duration });

const map = {};
let ok = 0, fail = 0;
for (const l of src.layers) {
  const base = { compositionName: TARGET };
  try {
    if (l.type === 'text') {
      const t = l.text || {};
      await tool('addTextLayer', {
        ...base, text: t.text || l.name, name: l.name,
        fontSize: t.fontSize, font: t.font, color: t.fillColor,
        position: l.transform.position.value
      });
    } else if (l.type === 'shape') {
      const items = (shapes[l.name] || []).filter((s) => s.type !== 'xform');
      const hasGeometry = items.some((s) => s.type === 'rect' || s.type === 'ellipse' || s.type === 'path');
      const pathItems = hasGeometry ? [] : (paths[l.name] || []).map((p) => ({ type: 'path', path: p }));
      await tool('addShapeEx', { ...base, name: l.name, shapes: [...pathItems, ...items] });
    } else {
      await tool('addNull', { ...base, name: l.name });
    }
    map[l.name] = l;
    ok++;
  } catch (e) {
    console.log('  FAIL create ' + l.name + ': ' + e.message);
    fail++;
  }
}
console.log('Created layers: ' + ok + ' ok, ' + fail + ' failed');

for (const l of src.layers) {
  const base = { layerName: l.name, compositionName: TARGET };
  try {
    await tool('setTransform', {
      ...base,
      position: l.transform.position.value,
      scale: l.transform.scale.value,
      rotation: l.transform.rotation.value,
      opacity: l.transform.opacity.value,
      anchorPoint: l.transform.anchor.value
    });
  } catch (e) { console.log('  FAIL transform ' + l.name + ': ' + e.message); fail++; }
}
console.log('Transforms applied');

for (const l of src.layers) {
  const base = { layerName: l.name, compositionName: TARGET };
  const props = [['position','position'],['scale','scale'],['rotation','rotation'],['opacity','opacity'],['anchor','anchorPoint']];
  for (const [srcKey, toolProp] of props) {
    const keys = l.transform[srcKey]?.keys || [];
    for (const k of keys) {
      try {
        await tool('setKeyframe', { ...base, property: toolProp, time: k.time, value: k.value });
      } catch (e) { console.log('  FAIL key ' + l.name + '/' + toolProp + '@' + k.time + ': ' + e.message); fail++; }
    }
  }
}
console.log('Keyframes applied');

for (const l of src.layers) {
  if (!l.parent) continue;
  try {
    await tool('parentLayer', { layerName: l.name, parentName: l.parent, compositionName: TARGET });
  } catch (e) { console.log('  FAIL parent ' + l.name + ': ' + e.message); fail++; }
}
console.log('Parents applied');

console.log('\nDONE: ' + ok + ' layers created, ' + fail + ' failures');
console.log('Report: use getCompState on ' + TARGET + ' to verify');
if (stderr) console.log('stderr:', stderr.slice(-1000));
server.kill();
