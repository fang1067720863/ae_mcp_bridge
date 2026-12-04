/* ae-bridge CEP bridge: WebSocket <-> CSInterface.evalScript */
'use strict';

(function () {
  var VERSION = '1.0.0';
  var DEFAULT_PORT = 48760;
  var TOOLS = [
    'aeBridgeStatus', 'getProjectInfo', 'listComps', 'listFootage', 'saveProject',
    'getCompState', 'getLayer', 'createComp', 'importImage', 'setCompDuration',
    'setCompFps', 'setCompBg',
    'deleteComp', 'duplicateComp', 'deleteFootageByName', 'getShapePaths', 'buildLottery',
    'setLayerName', 'setLayerLabel', 'setLayerEnabled', 'setLayerSolo', 'setLayerShy',
    'setLayer3D', 'setLayerStartTime', 'addCamera', 'addLight',
    'addSolid', 'addNull', 'addAdjustment', 'addShapeLayer', 'addShapeEx',
    'addTextLayer', 'styleText', 'setTransform', 'setBlendingMode', 'setTrackMatte',
    'addMask', 'precompose', 'parentLayer', 'reorderLayer', 'duplicateLayer',
    'deleteLayer', 'trimLayer', 'setKeyframe', 'setKeyframes', 'clearKeyframes', 'setKeyframeEase',
    'setInterpolation', 'setMotionBlur', 'getKeyframes', 'setExpression',
    'applyExpressionTemplate', 'addExpressionControl', 'linkProperties',
    'addEffect', 'setEffectProperties', 'setEffectKeyframe', 'setEffectExpression',
    'applyGradient', 'exportFrame',
    'getProjectItems', 'createFolder', 'moveItemToFolder', 'renameItem', 'duplicateItem',
    'deleteItem', 'replaceFootage', 'getFootageInfo', 'setActiveComp', 'setWorkArea',
    'setCompResolution', 'getSelectedLayers', 'selectLayer', 'deselectAll',
    'setLayerAudioEnabled', 'setLayerGuide', 'setLayerTimeRemap', 'setLayerQuality',
    'addLayerMarker', 'getLayerMarkers', 'setShapePath',
    'removeEffect', 'duplicateEffect', 'setEffectEnabled', 'getEffectProperties',
    'getAEVersion', 'getProjectPath', 'getActiveCompName', 'getCompInfo', 'getLayerNames',
    'getLayerInfo', 'setTextStroke', 'setTextLeading', 'setTextBaselineShift',
    'addShapePath', 'deleteShapePath', 'setShapeFill', 'setShapeStroke', 'setShapeOpacity',
    'setShapeStrokeWidth', 'setShapeStrokeColor', 'setShapeFillColor', 'setShapePosition',
    'setShapeRotation', 'setShapeScale', 'setShapeAnchorPoint', 'setShapeRect', 'setShapeEllipse'
  ];

  var cs = new CSInterface();
  var env = cs.getHostEnvironment();
  var host = env.appId || env.hostName || 'AEFT';
  if (host === 'ADBE After Effects' || host === 'After Effects') host = 'AEFT';

  var els = {
    dot: document.getElementById('dot'),
    status: document.getElementById('status'),
    host: document.getElementById('host'),
    port: document.getElementById('port'),
    log: document.getElementById('log')
  };
  var port = parseInt(localStorage.getItem('aeBridgePort') || String(DEFAULT_PORT), 10);
  els.port.value = String(port);

  var ws = null;
  var retryMs = 1000;
  var jsxLoaded = false;

  function log(text) {
    var line = new Date().toLocaleTimeString() + '  ' + text;
    els.log.value = line + '\n' + els.log.value;
    if (els.log.value.length > 6000) els.log.value = els.log.value.slice(0, 6000);
    els.status.textContent = text;
  }
  function setDot(state) {
    els.dot.className = 'dot ' + state;
  }
  function jsxPath() {
    var root = cs.getSystemPath(SystemPath.EXTENSION).replace(/\\/g, '/');
    return root.replace(/\/$/, '') + '/jsx/tools.jsx';
  }
  function loadJsx(callback) {
    var script = '$.evalFile(' + JSON.stringify(jsxPath()) + ')';
    cs.evalScript(script, function (result) {
      log('jsx evalFile -> ' + String(result).slice(0, 100));
      cs.evalScript('typeof aeBridgeCall', function (t) {
        jsxLoaded = String(t).indexOf('function') >= 0;
        log('typeof aeBridgeCall -> ' + String(t));
        if (callback) callback(jsxLoaded);
      });
    });
  }
  function parseJsxResult(raw) {
    if (typeof raw !== 'string' || !raw || raw === 'undefined' || raw === 'null') {
      return { ok: false, error: 'JSX did not return a result (raw=' + JSON.stringify(raw) + ')' };
    }
    try {
      return JSON.parse(raw);
    } catch (e) {
      return { ok: false, error: 'JSX returned invalid JSON: ' + raw.slice(0, 200) };
    }
  }
  function evalTool(payload, callback) {
    var callScript = 'aeBridgeCall(' + JSON.stringify(JSON.stringify(payload)) + ')';
    var script = jsxLoaded ? callScript : ('$.evalFile(' + JSON.stringify(jsxPath()) + '); ' + callScript);
    log('eval -> ' + payload.tool);
    cs.evalScript(script, function (raw) {
      log('eval <- ' + payload.tool + ' raw=' + String(raw).slice(0, 120));
      var result = parseJsxResult(raw);
      if (result && result.ok === false && /not defined|undefined|did not return/i.test(result.error || '') && !payload.input.__jsxRetried) {
        log('jsx retry: ' + result.error);
        jsxLoaded = false;
        loadJsx(function () {
          payload.input.__jsxRetried = true;
          evalTool(payload, callback);
        });
        return;
      }
      callback(result);
    });
  }
  function handleCall(msg) {
    log('call <- ' + msg.tool + ' #' + msg.id);
    var payload = { tool: msg.tool, input: msg.input || {} };
    evalTool(payload, function (result) {
      var reply = { id: msg.id };
      if (result && result.ok) {
        reply.ok = true;
        reply.data = result.data;
        if (result.image) reply.image = result.image;
      } else {
        reply.ok = false;
        reply.error = (result && result.error) || 'Unknown JSX error';
      }
      try { ws.send(JSON.stringify(reply)); } catch (e) { log('reply failed: ' + e.message); }
    });
  }
  function connect() {
    var url = 'ws://127.0.0.1:' + port;
    try { ws = new WebSocket(url); } catch (e) {
      setDot('bad');
      log('WebSocket error: ' + e.message);
      setTimeout(connect, retryMs);
      return;
    }
    ws.onopen = function () {
      setDot('ok');
      retryMs = 1000;
      ws.send(JSON.stringify({
        type: 'hello',
        host: host,
        hostVersion: env.appVersion || '',
        bridgeVersion: VERSION,
        groups: [],
        tools: TOOLS
      }));
      log('connected to ' + url + ' as ' + host);
      loadJsx();
    };
    ws.onmessage = function (event) {
      var msg;
      try { msg = JSON.parse(event.data); } catch (e) { return; }
      if (msg.type === 'welcome') { log('MCP server accepted bridge'); return; }
      if (msg.type === 'rejected') { setDot('bad'); log('rejected: ' + msg.reason); return; }
      if (msg.id !== undefined && msg.tool) handleCall(msg);
    };
    ws.onerror = function () { setDot('bad'); };
    ws.onclose = function () {
      setDot('bad');
      jsxLoaded = false;
      log('disconnected, retry in ' + (retryMs / 1000) + 's');
      setTimeout(connect, retryMs);
      retryMs = Math.min(retryMs * 2, 10000);
    };
  }

  els.host.textContent = host + '  ' + (env.appVersion || '');
  document.getElementById('apply').addEventListener('click', function () {
    var p = parseInt(els.port.value, 10);
    if (!p || p < 1 || p > 65535) { log('invalid port'); return; }
    localStorage.setItem('aeBridgePort', String(p));
    port = p;
    if (ws) { try { ws.close(); } catch (e) {} } else connect();
  });

  connect();
})();
