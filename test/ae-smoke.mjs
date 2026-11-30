/* Real-AE smoke test: call every tool through MCP stdio, write a JSON report.
 * Run this AFTER restarting AE and opening the "AE Bridge" panel. */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const PORT = process.env.AE_BRIDGE_PORT || '48760';
const env = { ...process.env, AE_BRIDGE_PORT: PORT };
const server = spawn(process.execPath, ['server/index.mjs'], { cwd: process.cwd(), env, stdio: ['pipe', 'pipe', 'pipe'] });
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
function callTool(name, args) {
  return rpc('tools/call', { name, arguments: args });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await sleep(500);
await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'ae-smoke', version: '1' } });
await sleep(100);

const comp = 'AE_Bridge_Smoke_' + Date.now();
const calls = [
  ['aeBridgeStatus', {}],
  ['ping', {}],
  ['createComp', { name: comp, width: 1280, height: 720, fps: 25, duration: 5 }],
  ['getCompState', { compositionName: comp }],
  ['addNull', { name: 'Smoke_Null', compositionName: comp }],
  ['addSolid', { name: 'Smoke_Solid', color: [1, 0, 0, 1], compositionName: comp }],
  ['addShapeLayer', { name: 'Smoke_Shape', shape: 'rect', size: [200, 100], position: [100, 100], fill: [0, 1, 0, 1], compositionName: comp }],
  ['addTextLayer', { text: 'Smoke', name: 'Smoke_Text', fontSize: 48, position: [200, 200], compositionName: comp }],
  ['styleText', { layerName: 'Smoke_Text', text: 'Smoke2', fontSize: 60, compositionName: comp }],
  ['setTransform', { layerName: 'Smoke_Null', position: [10, 20], scale: [50, 50], rotation: 15, opacity: 80, compositionName: comp }],
  ['setKeyframe', { layerName: 'Smoke_Null', property: 'position', time: 0, value: [10, 20], compositionName: comp }],
  ['setKeyframes', { layerName: 'Smoke_Null', property: 'opacity', keyframes: [{ time: 0, value: 0 }, { time: 1, value: 100, easeOut: 0.5 }], compositionName: comp }],
  ['getKeyframes', { layerName: 'Smoke_Null', property: 'opacity', compositionName: comp }],
  ['setKeyframeEase', { layerName: 'Smoke_Null', property: 'opacity', keyIndex: 1, speedOut: 0.5, influenceOut: 50, compositionName: comp }],
  ['setInterpolation', { layerName: 'Smoke_Null', property: 'position', keyIndex: 1, spatial: 'LINEAR', compositionName: comp }],
  ['setMotionBlur', { layerName: 'Smoke_Null', enabled: true, shutterAngle: 180, compositionName: comp }],
  ['setExpression', { layerName: 'Smoke_Null', property: 'rotation', expression: 'time*30', compositionName: comp }],
  ['applyExpressionTemplate', { layerName: 'Smoke_Null', property: 'scale', template: 'wiggle', vars: { frequency: 2, amplitude: 10 }, compositionName: comp }],
  ['addExpressionControl', { layerName: 'Smoke_Null', control: 'slider', name: 'Smoke_Slider', value: 50, compositionName: comp }],
  ['linkProperties', { sourceLayer: 'Smoke_Null', sourceProperty: 'position', targetLayer: 'Smoke_Solid', targetProperty: 'position', compositionName: comp }],
  ['addTextAnimator', { layerName: 'Smoke_Text', preset: 'opacity', startTime: 0, endTime: 1, from: [0], to: [100], compositionName: comp }],
  ['addEffect', { layerName: 'Smoke_Solid', effect: 'ADBE Gaussian Blur 2', compositionName: comp }],
  ['setEffectProperties', { layerName: 'Smoke_Solid', effect: 'ADBE Gaussian Blur 2', properties: [{ index: 1, value: 5 }], compositionName: comp }],
  ['setEffectKeyframe', { layerName: 'Smoke_Solid', effect: 'ADBE Gaussian Blur 2', propertyIndex: 1, keyframes: [{ time: 0, value: 0 }, { time: 1, value: 10 }], compositionName: comp }],
  ['setEffectExpression', { layerName: 'Smoke_Solid', effect: 'ADBE Gaussian Blur 2', propertyIndex: 1, expression: 'time*5', compositionName: comp }],
  // applyGradient disabled: crashes AE 26.5, see STATUS.md
  ['addMask', { layerName: 'Smoke_Solid', name: 'Smoke_Mask', shape: 'rect', bounds: [0, 0, 200, 200], compositionName: comp }],
  ['setTrackMatte', { layerName: 'Smoke_Solid', matteLayerName: 'Smoke_Null', mode: 'alpha', compositionName: comp }],
  ['parentLayer', { layerName: 'Smoke_Solid', parentName: 'Smoke_Null', compositionName: comp }],
  ['reorderLayer', { layerName: 'Smoke_Text', index: 1, compositionName: comp }],
  ['duplicateLayer', { layerName: 'Smoke_Text', compositionName: comp }],
  ['trimLayer', { layerName: 'Smoke_Null', in: 0, out: 2, compositionName: comp }],
  ['setBlendingMode', { layerName: 'Smoke_Solid', mode: 'MULTIPLY', compositionName: comp }],
  ['getLayer', { layerName: 'Smoke_Null', compositionName: comp }],
  ['addAdjustment', { name: 'Smoke_Adjustment', compositionName: comp }],
  ['precompose', { layerNames: ['Smoke_Text', 'Smoke_Text 2'], name: 'Smoke_Precomp', compositionName: comp }],
  ['exportFrame', { time: 0, compositionName: comp }],
  ['importImage', { path: 'C:/Windows/Web/Wallpaper/HP Backgrounds/backgroundDefault.jpg', compositionName: comp }],
  ['deleteComp', { compositionName: comp }]
];

const results = [];
for (const [name, args] of calls) {
  let reply;
  let timedOut = false;
  try {
    reply = await Promise.race([
      callTool(name, args),
      new Promise((resolve) => setTimeout(() => resolve(null), 8000))
    ]);
    timedOut = reply === null;
  } catch (e) {
    timedOut = true;
  }
  let status = 'PASS';
  let detail = '';
  if (timedOut) {
    status = 'FAIL';
    detail = 'timeout (8s)';
  } else if (reply.result?.isError || reply.error) {
    status = 'FAIL';
    detail = reply.result?.content?.[0]?.text || JSON.stringify(reply.error);
  } else {
    const text = reply.result?.content?.[0]?.text || '';
    detail = text.length > 300 ? text.slice(0, 300) + '…' : text;
    const img = reply.result?.content?.[1];
    if (img?.type === 'image') {
      const b64len = (img.data || '').length;
      if (b64len === 0) {
        status = 'FAIL';
        detail += ' [image content empty]';
      } else {
        detail += ' [image ' + b64len + ' base64 chars]';
      }
    } else if (name === 'exportFrame') {
      status = 'FAIL';
      detail += ' [no image content]';
    }
  }
  results.push({ tool: name, status, detail });
  console.log(status.padEnd(4) + ' ' + name.padEnd(22) + (status === 'FAIL' ? detail : ''));
}

const failures = results.filter((r) => r.status === 'FAIL');
const report = {
  time: new Date().toISOString(),
  port: PORT,
  total: results.length,
  passed: results.length - failures.length,
  failed: failures.length,
  results,
  serverStderr: stderr.slice(-2000)
};
writeFileSync('test/ae-smoke-report.json', JSON.stringify(report, null, 2));
console.log('\nReport: test/ae-smoke-report.json');
console.log('Passed ' + report.passed + '/' + report.total);
if (stderr) console.log('Server stderr (tail):\n' + report.serverStderr);

server.kill();
process.exit(failures.length ? 1 : 0);
