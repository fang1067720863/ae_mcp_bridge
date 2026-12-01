/* Build the Lottery composition directly from the reference image via MCP tools. */
import { spawn } from 'node:child_process';

const TARGET = 'Lottery_MCP';
const W = 1920, H = 1080, FPS = 30, DUR = 6;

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
async function tool(name, args) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const reply = await Promise.race([
      rpc('tools/call', { name, arguments: args }),
      new Promise((r) => setTimeout(() => r(null), 15000))
    ]);
    if (reply) {
      const res = reply.result;
      if (res?.isError) throw new Error(name + ': ' + (res.content?.[0]?.text || 'unknown'));
      await sleep(20);
      return res?.content?.[0]?.text || '';
    }
    console.log('  RETRY ' + name + ' #' + attempt);
    await sleep(400);
  }
  throw new Error('timeout: ' + name);
}
await sleep(500);
await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'lottery-build', version: '1' } });

const hex = (s) => {
  const v = s.replace('#', '');
  return [parseInt(v.slice(0, 2), 16) / 255, parseInt(v.slice(2, 4), 16) / 255, parseInt(v.slice(4, 6), 16) / 255, 1];
};
const C = {
  bg: hex('#0d0e10'), grid: hex('#ffffff'), card: hex('#08090a'),
  cardLine: hex('#1d1e21'), dash: hex('#5d5f66'), orange: hex('#e56d3c'),
  gray: hex('#a7a7ad'), white: hex('#f5f5f7'), ring: hex('#7a7b80')
};
let ok = 0, fail = 0;
const B = { compositionName: TARGET };

async function attempt(name, fn) {
  try { await fn(); ok++; return true; }
  catch (e) { console.log('  FAIL ' + name + ': ' + e.message); fail++; return false; }
}
async function shape(name, opts, anim = {}) {
  const pos = opts.position;
  const clean = { ...opts, position: [0, 0] };
  const added = await attempt('shape ' + name, () => tool('addShapeLayer', { ...B, name, ...clean }));
  if (!added) return;
  if (opts.anchorPoint) await attempt('anchor ' + name, () => tool('setTransform', { ...B, layerName: name, anchorPoint: opts.anchorPoint }));
  if (pos) await attempt('pos ' + name, () => tool('setTransform', { ...B, layerName: name, position: pos }));
  await animate(name, anim);
}
async function text(name, value, opts, anim = {}) {
  const added = await attempt('text ' + name, () => tool('addTextLayer', {
    ...B, name, text: value, fontSize: opts.fontSize, font: opts.font, color: opts.color.slice(0, 3), position: opts.position
  }));
  if (!added) return;
  await attempt('align ' + name, () => tool('styleText', { ...B, layerName: name, alignment: 'center' }));
  await animate(name, anim);
}
async function animate(name, anim) {
  for (const [t, v] of anim.opacity || []) {
    await attempt('opacity ' + name + '@' + t, () => tool('setKeyframe', { ...B, layerName: name, property: 'opacity', time: t, value: v }));
  }
  for (const [t, v] of anim.scale || []) {
    await attempt('scale ' + name + '@' + t, () => tool('setKeyframe', { ...B, layerName: name, property: 'scale', time: t, value: v }));
  }
  for (const [t, v] of anim.position || []) {
    await attempt('position ' + name + '@' + t, () => tool('setKeyframe', { ...B, layerName: name, property: 'position', time: t, value: v }));
  }
}
const fade = (a, b) => ({ opacity: [[a, 0], [b, 100]] });
const pop = (a, b) => ({ opacity: [[a, 0], [a + 0.08, 100]], scale: [[a, [0, 0, 100]], [b, [110, 110, 100]], [b + 0.15, [100, 100, 100]]] });

try { await tool('deleteComp', { compositionName: TARGET }); } catch (e) {}
console.log('Creating ' + TARGET + ' ' + W + 'x' + H + ' @' + FPS + 'fps');
await tool('createComp', { name: TARGET, width: W, height: H, fps: FPS, duration: DUR });

await attempt('background', () => tool('addSolid', { ...B, name: 'BG', color: C.bg, width: W, height: H, duration: DUR }));

for (let x = 240; x < W; x += 240) {
  await attempt('gridV' + x, async () => {
    await tool('addSolid', { ...B, name: 'Grid_V_' + x, color: C.grid, width: 2, height: H, duration: DUR });
    await tool('setTransform', { ...B, layerName: 'Grid_V_' + x, position: [x, H / 2, 0], opacity: 4 });
  });
}
for (let y = 180; y < H; y += 180) {
  await attempt('gridH' + y, async () => {
    await tool('addSolid', { ...B, name: 'Grid_H_' + y, color: C.grid, width: W, height: 2, duration: DUR });
    await tool('setTransform', { ...B, layerName: 'Grid_H_' + y, position: [W / 2, y, 0], opacity: 4 });
  });
}

const bx = 124, by = 227, bw = 791, bh = 474, dash = 40, gap = 24;
let di = 0;
for (let x = bx; x < bx + bw; x += dash + gap) {
  const w = Math.min(dash, bx + bw - x);
  if (w <= 0) continue;
  di++;
  await shape('Dash_T_' + di, { shape: 'rect', size: [w, 3], position: [x + w / 2, by], fill: C.dash }, fade(0, 0.7));
  await shape('Dash_B_' + di, { shape: 'rect', size: [w, 3], position: [x + w / 2, by + bh], fill: C.dash }, fade(0, 0.7));
}
for (let y = by; y < by + bh; y += dash + gap) {
  const h = Math.min(dash, by + bh - y);
  if (h <= 0) continue;
  di++;
  await shape('Dash_L_' + di, { shape: 'rect', size: [3, h], position: [bx, y + h / 2], fill: C.dash }, fade(0, 0.7));
  await shape('Dash_R_' + di, { shape: 'rect', size: [3, h], position: [bx + bw, y + h / 2], fill: C.dash }, fade(0, 0.7));
}

const cards = [
  { name: 'Card_Square', glyph: '\u25A1', x: 272, font: 'SegoeUISymbol', size: 112 },
  { name: 'Card_Question', glyph: '?', x: 516, font: 'Arial-BoldMT', size: 126 },
  { name: 'Card_Star', glyph: '\u2606', x: 760, font: 'SegoeUISymbol', size: 118 }
];
for (let i = 0; i < cards.length; i++) {
  const c = cards[i];
  const t0 = 0.18 + i * 0.14;
  await shape(c.name, { shape: 'rect', size: [211, 389], position: [c.x, 470], fill: C.card, stroke: C.cardLine, strokeWidth: 2 }, pop(t0, t0 + 0.35));
  await text(c.name + '_Glyph', c.glyph, { fontSize: c.size, font: c.font, color: C.white, position: [c.x, 455] }, pop(t0 + 0.12, t0 + 0.45));
}

await shape('Sparkle_Circle', { shape: 'ellipse', size: [88, 88], position: [526, 263], fill: C.bg, stroke: C.orange, strokeWidth: 3 }, pop(0.55, 0.85));
await text('Sparkle_Icon', '\u2726', { fontSize: 46, font: 'SegoeUISymbol', color: C.orange, position: [526, 261] }, pop(0.68, 0.95));
await shape('Slider_Line', { shape: 'rect', size: [6, 220], position: [942, 381], fill: C.dash }, fade(0.5, 1.0));
await shape('Slider_Knob', { shape: 'ellipse', size: [50, 50], position: [944, 293], fill: C.card, stroke: C.dash, strokeWidth: 3 }, pop(0.55, 0.9));
await shape('Slider_Handle', { shape: 'rect', size: [44, 71], position: [942, 497], fill: C.card, stroke: C.cardLine, strokeWidth: 2 }, fade(0.7, 1.1));
await shape('Divider', { shape: 'rect', size: [2, 690], position: [1040, 604], fill: C.dash }, fade(0.8, 1.2));

const rings = [
  { n: 'Ring_Glow_1', d: 560, fill: C.orange, op: 6 },
  { n: 'Ring_Glow_2', d: 470, fill: C.orange, op: 10 },
  { n: 'Ring_Outer', d: 516, stroke: C.ring, w: 2, op: 70 },
  { n: 'Ring_Orange_1', d: 462, stroke: C.orange, w: 2, op: 95 },
  { n: 'Ring_Orange_2', d: 338, stroke: C.orange, w: 2, op: 95 },
  { n: 'Bullseye', d: 124, fill: C.orange, op: 100 }
];
for (let i = 0; i < rings.length; i++) {
  const r = rings[i];
  const t0 = 0.9 + i * 0.12;
  await shape(r.n, {
    shape: 'ellipse', size: [r.d, r.d], position: [1538, 487],
    fill: r.fill, stroke: r.stroke, strokeWidth: r.w
  }, { opacity: [[t0, 0], [t0 + 0.25, r.op]], scale: [[t0, [70, 70, 100]], [t0 + 0.35, [105, 105, 100]], [t0 + 0.5, [100, 100, 100]]] });
}

await shape('Arrow_Line', {
  shape: 'rect', size: [285, 5], position: [1244, 487],
  anchorPoint: [-142.5, 0], fill: C.white
}, { opacity: [[1.35, 0], [1.5, 100]], scale: [[1.35, [0, 100, 100]], [2.05, [100, 100, 100]]] });
await text('Arrow_Chevrons', '\u00BB', { fontSize: 78, font: 'Arial-BoldMT', color: C.orange, position: [1192, 484] }, fade(1.35, 1.65));

await text('Title_Lottery', 'Lottery', { fontSize: 122, font: 'Arial-BoldMT', color: C.gray, position: [517, 866] }, {
  opacity: [[0.3, 0], [0.7, 100]], position: [[0.3, [517, 920, 0]], [0.7, [517, 866, 0]]]
});
await text('Title_Direction', 'Direction', { fontSize: 122, font: 'Arial-BoldMT', color: C.white, position: [1550, 862] }, {
  opacity: [[1.7, 0], [2.1, 100]], position: [[1.7, [1550, 916, 0]], [2.1, [1550, 862, 0]]]
});
await shape('Underline', {
  shape: 'rect', size: [457, 11], position: [1324, 958],
  anchorPoint: [-228.5, 0], fill: C.orange
}, { scale: [[2.1, [0, 100, 100]], [2.65, [100, 100, 100]]] });

console.log('DONE: ' + ok + ' operations ok, ' + fail + ' failed');
console.log('Verify with getCompState on ' + TARGET);
if (stderr) console.log('stderr:', stderr.slice(-500));
server.kill();
