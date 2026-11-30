/* Fake CEP panel for testing the MCP server without After Effects. */
import { connectWs } from '../server/ws.mjs';

const port = parseInt(process.env.AE_BRIDGE_PORT || '48760', 10);

function fakeResult(tool, input) {
  switch (tool) {
    case 'getCompState':
      return { name: 'Mock Comp', width: 1920, height: 1080, fps: 25, duration: 10, layers: [] };
    case 'createComp':
      return { name: input.name, id: 1, width: input.width || 1920, height: input.height || 1080 };
    case 'aeBridgeStatus':
      return { mock: true };
    default:
      return { tool, echo: input, mock: true };
  }
}

const conn = await connectWs({
  port,
  onMessage: (text) => {
    let msg;
    try { msg = JSON.parse(text); } catch (e) { return; }
    if (msg.type === 'welcome') {
      console.log('[mock-cep] connected to bridge on port ' + port);
      return;
    }
    if (msg.id !== undefined && msg.tool) {
      console.log('[mock-cep] call ' + msg.tool, JSON.stringify(msg.input));
      conn.send(JSON.stringify({ id: msg.id, ok: true, data: fakeResult(msg.tool, msg.input || {}) }));
    }
  },
  onClose: () => console.log('[mock-cep] disconnected')
});

conn.send(JSON.stringify({
  type: 'hello',
  host: 'AEFT',
  hostVersion: 'mock',
  engineVersion: 'mock',
  bridgeVersion: '0.1.0-mock',
  groups: [],
  tools: []
}));

console.log('[mock-cep] ready, press Ctrl+C to stop');
