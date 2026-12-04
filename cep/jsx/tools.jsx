/*
 * ae-bridge JSX tool library  v1.0.0
 * Entry point: aeBridgeCall(payloadJsonString) -> JSON string {ok,data|error}
 * Loaded via CEP manifest <ScriptPath> and/or $.evalFile().
 */

var aeBridgeVersion = '1.0.0';

function aeBridgeOk(data) {
  return JSON.stringify({ ok: true, data: data === undefined ? {} : data });
}
function aeBridgeFail(e) {
  var msg = (e && e.message) ? e.message : String(e);
  return JSON.stringify({ ok: false, error: msg });
}
function aeBridgeComp(input) {
  var project = app.project;
  if (!project) throw new Error('No AE project is open');
  if (input.compositionName) {
    for (var i = 1; i <= project.numItems; i++) {
      var item = project.item(i);
      if (item instanceof CompItem && item.name === input.compositionName) return item;
    }
    throw new Error('Comp not found: ' + input.compositionName);
  }
  var active = project.activeItem;
  if (!(active instanceof CompItem)) throw new Error('No active composition');
  return active;
}
function aeBridgeFindItem(name) {
  for (var i = 1; i <= app.project.numItems; i++) {
    var item = app.project.item(i);
    if (item.name === name) return item;
  }
  throw new Error('Project item not found: ' + name);
}
function aeBridgeFindShapeProps(group, matchName, out) {
  if (!group) return out;
  for (var i = 1; i <= group.numProperties; i++) {
    var it = null;
    try { it = group.property(i); } catch (e) {}
    if (!it) continue;
    var mn = '';
    try { mn = it.matchName || ''; } catch (e2) {}
    if (mn === matchName) out.push(it);
    else if (mn === 'ADBE Vector Group' || mn === 'ADBE Vectors Group' || mn === 'ADBE Vector Materials Group') {
      aeBridgeFindShapeProps(it, matchName, out);
    }
  }
  return out;
}
function aeBridgeFindShapeProp(layer, matchName) {
  var root = aeBridgeShapeRoot(layer);
  if (!root) return null;
  var out = [];
  aeBridgeFindShapeProps(root, matchName, out);
  return out.length ? out[0] : null;
}
function aeBridgeFindShapePathGroup(group, out) {
  if (!group) return null;
  for (var i = 1; i <= group.numProperties; i++) {
    var it = null;
    try { it = group.property(i); } catch (e) {}
    if (!it) continue;
    var mn = '';
    try { mn = it.matchName || ''; } catch (e2) {}
    if (mn === 'ADBE Vector Shape - Group') out.push(it);
    else if (mn === 'ADBE Vector Group' || mn === 'ADBE Vectors Group' || mn === 'ADBE Vector Materials Group') {
      var found = aeBridgeFindShapePathGroup(it, out);
      if (found) return found;
    }
  }
  return null;
}
function aeBridgeLayer(comp, input) {
  var layer = null;
  if (input.layerName) layer = comp.layers.byName(input.layerName);
  else if (input.layerIndex) layer = comp.layers[input.layerIndex];
  if (!layer) throw new Error('Layer not found: ' + (input.layerName || input.layerIndex));
  return layer;
}
function aeBridgeReadProp(prop) {
  if (!prop) return null;
  try {
    var v = prop.value;
    if (v && typeof v === 'object' && v.length !== undefined) {
      var out = [];
      for (var i = 0; i < v.length; i++) out.push(v[i]);
      return out;
    }
    return v;
  } catch (e) { return null; }
}
function aeBridgeTransform(layer) {
  var names = ['ADBE Transform Groups', 'Transform', '变换', 'ADBE Transform Group'];
  for (var i = 0; i < names.length; i++) {
    var tr = null;
    try { tr = layer.property(names[i]); } catch (e) {}
    if (tr) return tr;
  }
  return null;
}
function aeBridgeTextDocProp(layer) {
  var groups = ['ADBE Text Properties', 'Text', '文字'];
  for (var i = 0; i < groups.length; i++) {
    var group = null;
    try { group = layer.property(groups[i]); } catch (e) {}
    if (group) {
      var doc = null;
      try { doc = group.property('ADBE Text Document'); } catch (e2) {}
      if (doc) return doc;
    }
  }
  throw new Error('Text document property not found on layer: ' + layer.name);
}
function aeBridgeProp(layer, path) {
  var key = String(path || '').toLowerCase();
  var tr = aeBridgeTransform(layer);
  if (!tr) throw new Error('Transform group not found on layer: ' + layer.name);
  if (key === 'position') return tr.property('ADBE Position');
  if (key === 'scale') return tr.property('ADBE Scale');
  if (key === 'rotation' || key === 'rotate') return tr.property('ADBE Rotate Z');
  if (key === 'opacity') return tr.property('ADBE Opacity');
  if (key === 'anchor' || key === 'anchorpoint') return tr.property('ADBE Anchor Point');

  var parts = String(path).split('/');
  if (parts[0].toLowerCase() === 'effects' && parts.length >= 3) {
    var fx = aeBridgeEffect(layer, parts[1]);
    if (!fx) throw new Error('Effect not found: ' + parts[1]);
    var cur = fx;
    for (var j = 2; j < parts.length; j++) {
      cur = cur.property(parts[j]);
      if (!cur) throw new Error('Effect property not found: ' + parts[j]);
    }
    return cur;
  }
  var node = layer;
  for (var i = 0; i < parts.length; i++) {
    node = node.property(parts[i]);
    if (!node) throw new Error('Property not found: ' + path);
  }
  return node;
}
function aeBridgeEffects(layer) {
  var names = ['ADBE Effect Parade', 'Effects', '效果'];
  for (var i = 0; i < names.length; i++) {
    var p = null;
    try { p = layer.property(names[i]); } catch (e) {}
    if (p) return p;
  }
  return null;
}
function aeBridgeEffect(layer, nameOrIndex) {
  var parade = aeBridgeEffects(layer);
  if (!parade) return null;
  if (/^\d+$/.test(String(nameOrIndex))) return parade.property(parseInt(nameOrIndex, 10));
  for (var i = 1; i <= parade.numProperties; i++) {
    var fx = parade.property(i);
    if (fx.name === nameOrIndex || fx.matchName === nameOrIndex) return fx;
  }
  return null;
}
function aeBridgeKeyIndex(prop, time) {
  for (var i = 1; i <= prop.numKeys; i++) {
    if (Math.abs(prop.keyTime(i) - time) < 0.001) return i;
  }
  return -1;
}
function aeBridgeEaseDims(prop, value) {
  try {
    if (prop && prop.isSpatial) return 1;
  } catch (e) {}
  return (value && value.length !== undefined) ? value.length : 1;
}
function aeBridgeSetEase(prop, index, value, easeOut, easeIn) {
  if (easeOut === undefined && easeIn === undefined) return;
  var dims = aeBridgeEaseDims(prop, value);
  var out = [], inn = [];
  for (var i = 0; i < dims; i++) {
    out.push(new KeyframeEase(easeOut === undefined ? 0 : easeOut, 33));
    inn.push(new KeyframeEase(easeIn === undefined ? 0 : easeIn, 33));
  }
  prop.setTemporalEaseAtKey(index, inn, out);
}
function aeBridgeFileToBase64(file) {
  file.encoding = 'BINARY';
  file.open('r');
  var raw = file.read();
  file.close();
  if (!raw || raw.length === 0) return '';
  var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  var out = '';
  for (var i = 0; i < raw.length; i += 3) {
    var c1 = raw.charCodeAt(i);
    var c2 = (i + 1 < raw.length) ? raw.charCodeAt(i + 1) : 0;
    var c3 = (i + 2 < raw.length) ? raw.charCodeAt(i + 2) : 0;
    out += chars.charAt(c1 >> 2) +
      chars.charAt(((c1 & 3) << 4) | (c2 >> 4)) +
      ((i + 1 < raw.length) ? chars.charAt(((c2 & 15) << 2) | (c3 >> 6)) : '=') +
      ((i + 2 < raw.length) ? chars.charAt(c3 & 63) : '=');
  }
  return out;
}
function aeBridgeSummary(layer) {
  var tr = aeBridgeTransform(layer);
  var type = 'other';
  try {
    if (layer instanceof TextLayer) type = 'text';
    else if (layer instanceof ShapeLayer) type = 'shape';
    else if (layer instanceof AVLayer) type = 'av';
  } catch (e) {}
  var result = {
    index: layer.index,
    name: layer.name,
    type: type,
    'in': layer.inPoint,
    'out': layer.outPoint
  };
  if (tr) {
    result.position = aeBridgeReadProp(tr.property('ADBE Position'));
    result.scale = aeBridgeReadProp(tr.property('ADBE Scale'));
    result.rotation = aeBridgeReadProp(tr.property('ADBE Rotate Z'));
    result.opacity = aeBridgeReadProp(tr.property('ADBE Opacity'));
  }
  return result;
}

function aeBridgeEffectProp(fx, spec) {
  if (!fx) return null;
  if (spec.index !== undefined && spec.index !== null && spec.index !== '') {
    return fx.property(parseInt(spec.index, 10));
  }
  var wanted = String(spec.name || spec.property || '').toLowerCase();
  for (var k = 1; k <= fx.numProperties; k++) {
    var candidate = fx.property(k);
    var cn = String(candidate.name || '').toLowerCase();
    var cm = String(candidate.matchName || '').toLowerCase();
    if (cn === wanted || cm === wanted || cn.indexOf(wanted) >= 0 || cm.indexOf(wanted) >= 0 || wanted.indexOf(cn) >= 0) {
      return candidate;
    }
  }
  return null;
}
function aeBridgeShapeRoot(layer) {
  var names = ['ADBE Root Vectors Group', 'Contents', '内容'];
  for (var i = 0; i < names.length; i++) {
    var p = null;
    try { p = layer.property(names[i]); } catch (e) {}
    if (p) return p;
  }
  return null;
}
function aeBridgeVecPoints(points) {
  var out = [];
  if (!points || points.length === undefined) return out;
  for (var i = 0; i < points.length; i++) {
    var p = points[i];
    out.push([p[0], p[1]]);
  }
  return out;
}
function aeBridgeWalkShapePaths(group, out) {
  if (!group) return;
  for (var i = 1; i <= group.numProperties; i++) {
    var it = null;
    try { it = group.property(i); } catch (e) {}
    if (!it) continue;
    var mn = '';
    try { mn = it.matchName || ''; } catch (e2) {}
    if (mn === 'ADBE Vector Shape - Group') {
      var sh = null;
      try { sh = it.property('ADBE Vector Shape').value; } catch (e3) {}
      if (sh) {
        out.push({
          vertices: aeBridgeVecPoints(sh.vertices),
          inTangents: aeBridgeVecPoints(sh.inTangents),
          outTangents: aeBridgeVecPoints(sh.outTangents),
          closed: !!sh.closed
        });
      }
    } else if (mn === 'ADBE Vector Group' || mn === 'ADBE Vectors Group' || mn === 'ADBE Vector Materials Group') {
      aeBridgeWalkShapePaths(it, out);
    }
  }
}
function aeBridgeExprPath(path) {
  var key = String(path || '').toLowerCase();
  if (key === 'position') return 'transform.position';
  if (key === 'scale') return 'transform.scale';
  if (key === 'rotation') return 'transform.rotation';
  if (key === 'opacity') return 'transform.opacity';
  if (key === 'anchor' || key === 'anchorpoint') return 'transform.anchorPoint';
  return String(path);
}
function aeBridgeKeyIndexAt(prop, time, index) {
  if (index !== undefined && index !== null) return parseInt(index, 10);
  return aeBridgeKeyIndex(prop, time || 0);
}

function lotteryHex(s) {
  var v = String(s).replace('#', '');
  return [parseInt(v.substr(0, 2), 16) / 255, parseInt(v.substr(2, 2), 16) / 255, parseInt(v.substr(4, 2), 16) / 255, 1];
}
function lotteryFade(a, b) {
  return { opacity: [[a, 0], [b, 100]] };
}
function lotteryPop(a, b) {
  return { opacity: [[a, 0], [a + 0.08, 100]], scale: [[a, [0, 0, 100]], [b, [110, 110, 100]], [b + 0.15, [100, 100, 100]]] };
}
function lotteryAnim(compName, name, anim) {
  if (!anim) return;
  var i;
  if (anim.opacity) {
    for (i = 0; i < anim.opacity.length; i++) {
      aeBridgeHandlers.setKeyframe({ compositionName: compName, layerName: name, property: 'opacity', time: anim.opacity[i][0], value: anim.opacity[i][1] });
    }
  }
  if (anim.scale) {
    for (i = 0; i < anim.scale.length; i++) {
      aeBridgeHandlers.setKeyframe({ compositionName: compName, layerName: name, property: 'scale', time: anim.scale[i][0], value: anim.scale[i][1] });
    }
  }
  if (anim.position) {
    for (i = 0; i < anim.position.length; i++) {
      aeBridgeHandlers.setKeyframe({ compositionName: compName, layerName: name, property: 'position', time: anim.position[i][0], value: anim.position[i][1] });
    }
  }
}
function lotteryShape(compName, name, opts, anim) {
  var input = { compositionName: compName, name: name, shape: opts.shape || 'rect', size: opts.size, position: [0, 0] };
  if (opts.fill) input.fill = opts.fill;
  if (opts.stroke) input.stroke = opts.stroke;
  if (opts.strokeWidth !== undefined) input.strokeWidth = opts.strokeWidth;
  aeBridgeHandlers.addShapeLayer(input);
  if (opts.anchorPoint) aeBridgeHandlers.setTransform({ compositionName: compName, layerName: name, anchorPoint: opts.anchorPoint });
  if (opts.position) aeBridgeHandlers.setTransform({ compositionName: compName, layerName: name, position: opts.position });
  lotteryAnim(compName, name, anim);
}
function lotteryText(compName, name, value, opts, anim) {
  aeBridgeHandlers.addTextLayer({
    compositionName: compName, name: name, text: value, fontSize: opts.fontSize,
    font: opts.font, color: opts.color, position: opts.position
  });
  aeBridgeHandlers.styleText({ compositionName: compName, layerName: name, alignment: 'center' });
  lotteryAnim(compName, name, anim);
}
function lotterySolid(compName, name, opts) {
  aeBridgeHandlers.addSolid({
    compositionName: compName, name: name, color: opts.color,
    width: opts.width, height: opts.height, duration: opts.duration
  });
  if (opts.opacity !== undefined || opts.position) {
    var t = { compositionName: compName, layerName: name };
    if (opts.opacity !== undefined) t.opacity = opts.opacity;
    if (opts.position) t.position = opts.position;
    aeBridgeHandlers.setTransform(t);
  }
}

var aeBridgeHandlers = {
  ping: function (input) {
    return { version: aeBridgeVersion, appVersion: app.version, projectOpen: !!app.project };
  },

  getCompState: function (input) {
    var comp = aeBridgeComp(input);
    var layers = [];
    for (var i = 1; i <= comp.numLayers; i++) layers.push(aeBridgeSummary(comp.layers[i]));
    return {
      name: comp.name,
      width: comp.width,
      height: comp.height,
      fps: comp.frameRate,
      duration: comp.duration,
      frame: comp.currentFrame,
      layers: layers
    };
  },

  getShapePaths: function (input) {
    var comp = aeBridgeComp(input);
    var layers = {};
    for (var i = 1; i <= comp.numLayers; i++) {
      var layer = comp.layers[i];
      if (!(layer instanceof ShapeLayer)) continue;
      var root = aeBridgeShapeRoot(layer);
      if (!root) continue;
      var paths = [];
      aeBridgeWalkShapePaths(root, paths);
      if (paths.length) layers[layer.name] = paths;
    }
    return { comp: comp.name, layers: layers };
  },

  getKeyframes: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeProp(layer, input.property);
    var keys = [];
    for (var i = 1; i <= prop.numKeys; i++) {
      var k = { index: i, time: prop.keyTime(i), value: aeBridgeReadProp({ value: prop.keyValue(i) }) };
      try {
        var outEase = prop.keyOutTemporalEase(i);
        var inEase = prop.keyInTemporalEase(i);
        var mapEase = function (arr) {
          if (!arr) return [];
          var rows = [];
          for (var j = 0; j < arr.length; j++) {
            rows.push({ speed: arr[j].speed, influence: arr[j].influence });
          }
          return rows;
        };
        k.easeOut = mapEase(outEase);
        k.easeIn = mapEase(inEase);
        if (outEase && outEase.length) k.speedOut = outEase[0].speed;
        if (inEase && inEase.length) k.speedIn = inEase[0].speed;
      } catch (e) {}
      keys.push(k);
    }
    return { layer: layer.name, property: input.property, numKeys: prop.numKeys, keyframes: keys };
  },

  getLayer: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var info = aeBridgeSummary(layer);
    var tr = aeBridgeTransform(layer);
    var props = ['ADBE Position', 'ADBE Scale', 'ADBE Rotate Z', 'ADBE Opacity', 'ADBE Anchor Point'];
    var keyframes = {};
    for (var i = 0; i < props.length; i++) {
      var p = tr.property(props[i]);
      keyframes[props[i]] = p ? p.numKeys : 0;
    }
    var effects = [];
    var parade = aeBridgeEffects(layer);
    if (parade) {
      for (var j = 1; j <= parade.numProperties; j++) {
        effects.push({ index: j, name: parade.property(j).name, matchName: parade.property(j).matchName });
      }
    }
    info.keyframes = keyframes;
    info.effects = effects;
    return info;
  },

  createComp: function (input) {
    if (!input.name) throw new Error('name is required');
    var w = input.width || 1920;
    var h = input.height || 1080;
    var fps = input.fps || 25;
    var dur = input.duration || 10;
    var comp = app.project.items.addComp(input.name, w, h, 1, dur, fps);
    comp.openInViewer();
    return { name: comp.name, id: comp.id, width: w, height: h, fps: fps, duration: dur };
  },

  addSolid: function (input) {
    var comp = aeBridgeComp(input);
    var c = input.color || [1, 1, 1];
    var color = [c[0], c[1], c[2]];
    var layer = comp.layers.addSolid(color, input.name, input.width || comp.width, input.height || comp.height, 1, input.duration || comp.duration);
    return aeBridgeSummary(layer);
  },

  addNull: function (input) {
    var comp = aeBridgeComp(input);
    var layer = comp.layers.addNull();
    layer.name = input.name;
    return aeBridgeSummary(layer);
  },

  addAdjustment: function (input) {
    var comp = aeBridgeComp(input);
    var layer = comp.layers.addSolid([0, 0, 0], input.name || 'Adjustment', comp.width, comp.height, 1, comp.duration);
    try { layer.adjustmentLayer = true; } catch (e) {}
    return aeBridgeSummary(layer);
  },

  importImage: function (input) {
    var file = new File(input.path);
    if (!file.exists) throw new Error('File not found: ' + input.path);
    var io = new ImportOptions(file);
    var item = app.project.importFile(io);
    var result = { id: item.id, name: item.name, type: 'footage' };
    if (input.compositionName) {
      var comp = aeBridgeComp(input);
      var layer = comp.layers.add(item);
      if (input.layerName) layer.name = input.layerName;
      result.layer = aeBridgeSummary(layer);
    }
    return result;
  },

  addShapeLayer: function (input) {
    var comp = aeBridgeComp(input);
    var layer = comp.layers.addShape();
    layer.name = input.name;
    var root = layer.property('ADBE Root Vectors Group');
    var isEllipse = input.shape === 'ellipse';
    var shapeName = isEllipse ? 'ADBE Vector Shape - Ellipse' : 'ADBE Vector Shape - Rect';
    var shape = root.addProperty(shapeName);
    var sizeProp = shape.property(isEllipse ? 'ADBE Vector Ellipse Size' : 'ADBE Vector Rect Size');
    var posProp = shape.property(isEllipse ? 'ADBE Vector Ellipse Position' : 'ADBE Vector Rect Position');
    if (input.size) sizeProp.setValue(input.size);
    if (input.position) posProp.setValue(input.position);
    if (input.fill) {
      var fill = root.addProperty('ADBE Vector Graphic - Fill');
      fill.property('ADBE Vector Fill Color').setValue(input.fill);
    }
    if (input.stroke) {
      var stroke = root.addProperty('ADBE Vector Graphic - Stroke');
      stroke.property('ADBE Vector Stroke Color').setValue(input.stroke);
      if (input.strokeWidth) stroke.property('ADBE Vector Stroke Width').setValue(input.strokeWidth);
    }
    return aeBridgeSummary(layer);
  },

  addShapeEx: function (input) {
    var comp = aeBridgeComp(input);
    var layer = comp.layers.addShape();
    layer.name = input.name || 'Shape';
    var root = aeBridgeShapeRoot(layer);
    if (!root) throw new Error('Shape root not found');
    var group = root.addProperty('ADBE Vector Group');
    var contents = null;
    try { contents = group.property('ADBE Vectors Group'); } catch (e) {}
    var target = contents || root;
    var shapes = input.shapes || [];
    for (var i = 0; i < shapes.length; i++) {
      var s = shapes[i];
      if (s.type === 'rect') {
        var rect = target.addProperty('ADBE Vector Shape - Rect');
        if (s.size) rect.property('ADBE Vector Rect Size').setValue(s.size);
        if (s.pos) rect.property('ADBE Vector Rect Position').setValue(s.pos);
      } else if (s.type === 'ellipse') {
        var ell = target.addProperty('ADBE Vector Shape - Ellipse');
        if (s.size) ell.property('ADBE Vector Ellipse Size').setValue(s.size);
        if (s.pos) ell.property('ADBE Vector Ellipse Position').setValue(s.pos);
      } else if (s.type === 'path' && s.path) {
        var pathGroup = target.addProperty('ADBE Vector Shape - Group');
        var shapeProp = pathGroup.property('ADBE Vector Shape');
        var shape = shapeProp.value;
        if (s.path.vertices) shape.vertices = s.path.vertices;
        if (s.path.inTangents) shape.inTangents = s.path.inTangents;
        if (s.path.outTangents) shape.outTangents = s.path.outTangents;
        shape.closed = !!s.path.closed;
        shapeProp.setValue(shape);
      } else if (s.type === 'fill') {
        var fill = target.addProperty('ADBE Vector Graphic - Fill');
        if (s.color) fill.property('ADBE Vector Fill Color').setValue(s.color);
        if (s.opacity !== undefined) fill.property('ADBE Vector Fill Opacity').setValue(s.opacity);
      } else if (s.type === 'stroke') {
        var stroke = target.addProperty('ADBE Vector Graphic - Stroke');
        if (s.color) stroke.property('ADBE Vector Stroke Color').setValue(s.color);
        if (s.width !== undefined) stroke.property('ADBE Vector Stroke Width').setValue(s.width);
        if (s.opacity !== undefined) stroke.property('ADBE Vector Stroke Opacity').setValue(s.opacity);
      }
    }
    return aeBridgeSummary(layer);
  },

  addTextLayer: function (input) {
    var comp = aeBridgeComp(input);
    var layer = comp.layers.addText(input.text);
    layer.name = input.name || String(input.text).slice(0, 30);
    var docProp = aeBridgeTextDocProp(layer);
    var doc = docProp.value;
    if (input.fontSize) doc.fontSize = input.fontSize;
    if (input.font) doc.font = input.font;
    if (input.color) doc.fillColor = input.color;
    docProp.setValue(doc);
    if (input.position) aeBridgeTransform(layer).property('ADBE Position').setValue(input.position);
    return aeBridgeSummary(layer);
  },

  styleText: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    if (!(layer instanceof TextLayer)) throw new Error('Layer is not a text layer');
    var docProp = aeBridgeTextDocProp(layer);
    var doc = docProp.value;
    if (input.text !== undefined) doc.text = input.text;
    if (input.fontSize) doc.fontSize = input.fontSize;
    if (input.font) doc.font = input.font;
    if (input.color) doc.fillColor = input.color;
    if (input.tracking !== undefined) doc.tracking = input.tracking;
    if (input.alignment) {
      var j = input.alignment.toLowerCase();
      doc.justification = j === 'center' ? ParagraphJustification.CENTER_JUSTIFY :
        j === 'right' ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY;
    }
    docProp.setValue(doc);
    return aeBridgeSummary(layer);
  },

  setTransform: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var tr = aeBridgeTransform(layer);
    var map = {
      position: 'ADBE Position', scale: 'ADBE Scale', rotation: 'ADBE Rotate Z',
      opacity: 'ADBE Opacity', anchorPoint: 'ADBE Anchor Point'
    };
    for (var key in map) {
      if (input[key] !== undefined) tr.property(map[key]).setValue(input[key]);
    }
    return aeBridgeSummary(layer);
  },

  setKeyframe: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeProp(layer, input.property);
    var value = input.value === undefined ? prop.value : input.value;
    prop.setValueAtTime(input.time, value);
    var index = aeBridgeKeyIndex(prop, input.time);
    aeBridgeSetEase(prop, index, value, input.easeOut, input.easeIn);
    return { layer: layer.name, property: input.property, time: input.time, keyIndex: index, numKeys: prop.numKeys };
  },

  setKeyframes: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeProp(layer, input.property);
    if (input.clear) {
      var clearList = (input.clear === true) ? [input.property] : input.clear;
      for (var ci = 0; ci < clearList.length; ci++) {
        var cp = aeBridgeProp(layer, clearList[ci]);
        for (var di = cp.numKeys; di >= 1; di--) cp.removeKey(di);
      }
    }
    var list = input.keyframes || [];
    for (var i = 0; i < list.length; i++) {
      var k = list[i];
      var value = k.value === undefined ? prop.value : k.value;
      prop.setValueAtTime(k.time, value);
      aeBridgeSetEase(prop, aeBridgeKeyIndex(prop, k.time), value, k.easeOut, k.easeIn);
    }
    return { layer: layer.name, property: input.property, numKeys: prop.numKeys, cleared: !!input.clear };
  },

  clearKeyframes: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var list = (input.properties && input.properties.length) ? input.properties : [input.property];
    var cleared = {};
    for (var p = 0; p < list.length; p++) {
      var name = list[p];
      var prop = aeBridgeProp(layer, name);
      var n = prop.numKeys;
      for (var i = n; i >= 1; i--) prop.removeKey(i);
      cleared[name] = n;
    }
    return { layer: layer.name, cleared: cleared };
  },

  setKeyframeEase: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeProp(layer, input.property);
    var idx = aeBridgeKeyIndexAt(prop, input.time, input.keyIndex);
    if (idx < 1 || idx > prop.numKeys) throw new Error('Invalid keyframe index: ' + idx);
    var value = prop.keyValue(idx);
    var dims = aeBridgeEaseDims(prop, value);
    var out = [], inn = [];
    for (var i = 0; i < dims; i++) {
      out.push(new KeyframeEase(input.speedOut === undefined ? 0 : input.speedOut, input.influenceOut === undefined ? 33 : input.influenceOut));
      inn.push(new KeyframeEase(input.speedIn === undefined ? 0 : input.speedIn, input.influenceIn === undefined ? 33 : input.influenceIn));
    }
    prop.setTemporalEaseAtKey(idx, inn, out);
    return { layer: layer.name, property: input.property, keyIndex: idx, dimensions: dims };
  },

  setInterpolation: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeProp(layer, input.property);
    var idx = aeBridgeKeyIndexAt(prop, input.time, input.keyIndex);
    if (idx < 1 || idx > prop.numKeys) throw new Error('Invalid keyframe index: ' + idx);
    var result = { layer: layer.name, property: input.property, keyIndex: idx };
    if (input.spatial) {
      var si = String(input.spatial).toUpperCase();
      if (typeof SpatialInterpolation !== 'undefined' && SpatialInterpolation[si] !== undefined) {
        prop.setSpatialInterpolation(idx, SpatialInterpolation[si]);
        result.spatial = si;
      }
    }
    if (input.temporal) {
      var ti = String(input.temporal).toUpperCase();
      if (ti === 'LINEAR') {
        var v = prop.keyValue(idx);
        var dims = (v && v.length !== undefined) ? v.length : 1;
        var e = [];
        for (var j = 0; j < dims; j++) e.push(new KeyframeEase(0, 33));
        prop.setTemporalEaseAtKey(idx, e, e);
        result.temporal = 'LINEAR';
      } else if (ti === 'BEZIER') {
        prop.setTemporalInterpolation(idx);
        result.temporal = 'BEZIER';
      }
    }
    return result;
  },

  setMotionBlur: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    if (input.enabled !== undefined) layer.motionBlur = !!input.enabled;
    if (input.shutterAngle !== undefined) comp.shutterAngle = input.shutterAngle;
    if (input.shutterPhase !== undefined) comp.shutterPhase = input.shutterPhase;
    if (input.samples !== undefined) comp.motionBlurSamples = input.samples;
    return {
      layer: layer.name, motionBlur: layer.motionBlur,
      shutterAngle: comp.shutterAngle, shutterPhase: comp.shutterPhase, samples: comp.motionBlurSamples
    };
  },

  setExpression: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeProp(layer, input.property);
    prop.expression = input.expression || '';
    return { layer: layer.name, property: input.property, expression: prop.expression };
  },

  addTextAnimator: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    if (!(layer instanceof TextLayer)) throw new Error('Layer is not a text layer');
    var animators = null;
    var names = ['ADBE Text Animators', 'Text Animators', '动画制作工具'];
    var textProps = null;
    var propNames = ['ADBE Text Properties', 'Text', '文字'];
    for (var t = 0; t < propNames.length; t++) {
      var tp = null;
      try { tp = layer.property(propNames[t]); } catch (et) {}
      if (tp) { textProps = tp; break; }
    }
    for (var i = 0; i < names.length; i++) {
      var p = null;
      try { p = layer.property(names[i]); } catch (e) {}
      if (!p && textProps) { try { p = textProps.property(names[i]); } catch (e2) {} }
      if (p) { animators = p; break; }
    }
    if (!animators) throw new Error('Text animators group not found (checked layer root and Text Properties)');
    var animator = animators.addProperty('ADBE Text Animator');
    animator.name = input.name || input.preset || 'Animator';
    var props = null;
    var selectors = null;
    try { props = animator.property('ADBE Text Animator Properties'); } catch (e) {}
    try { selectors = animator.property('ADBE Text Selectors'); } catch (e2) {}
    var preset = String(input.preset || 'opacity').toLowerCase();
    var start = input.startTime === undefined ? 0 : input.startTime;
    var end = input.endTime === undefined ? 1 : input.endTime;
    var prop = null;
    if (props) {
      if (preset === 'opacity' || preset === 'fade') prop = props.addProperty('ADBE Text Opacity');
      else if (preset === 'position' || preset === 'slide') prop = props.addProperty('ADBE Text Position');
      else if (preset === 'scale') prop = props.addProperty('ADBE Text Scale');
      if (prop && input.from !== undefined) prop.setValueAtTime(start, input.from);
      if (prop && input.to !== undefined) prop.setValueAtTime(end, input.to);
    }
    if (selectors) {
      var selector = selectors.addProperty('ADBE Text Selector');
      try {
        var selStart = selector.property('ADBE Text Selector Start');
        if (selStart) { selStart.setValueAtTime(start, 0); selStart.setValueAtTime(end, 100); }
      } catch (e3) {}
    }
    return { layer: layer.name, animator: animator.name, preset: preset, start: start, end: end };
  },

  applyExpressionTemplate: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeProp(layer, input.property);
    var v = input.vars || {};
    var tpl = String(input.template || '').toLowerCase();
    var expr = '';
    if (tpl === 'wiggle') expr = 'wiggle(' + (v.frequency === undefined ? 2 : v.frequency) + ', ' + (v.amplitude === undefined ? 10 : v.amplitude) + ')';
    else if (tpl === 'loopout') expr = 'loopOut("' + (v.type || 'cycle') + '")';
    else if (tpl === 'loopin') expr = 'loopIn("' + (v.type || 'cycle') + '")';
    else if (tpl === 'linear') expr = 'linear(time, ' + (v.inTime === undefined ? 0 : v.inTime) + ', ' + (v.outTime === undefined ? 1 : v.outTime) + ', ' + (v.from === undefined ? 0 : v.from) + ', ' + (v.to === undefined ? 100 : v.to) + ')';
    else if (tpl === 'time') expr = 'time';
    else if (tpl === 'random') expr = 'random(' + (v.min === undefined ? 0 : v.min) + ', ' + (v.max === undefined ? 100 : v.max) + ')';
    else throw new Error('Unknown expression template: ' + input.template);
    prop.expression = expr;
    return { layer: layer.name, property: input.property, template: tpl, expression: prop.expression };
  },

  addExpressionControl: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var parade = aeBridgeEffects(layer);
    if (!parade) throw new Error('Layer has no effect parade');
    var map = {
      slider: 'ADBE Slider Control', checkbox: 'ADBE Checkbox Control',
      color: 'ADBE Color Control', point: 'ADBE Point Control',
      angle: 'ADBE Angle Control', dropdown: 'ADBE Dropdown Control'
    };
    var control = String(input.control || '').toLowerCase();
    var match = map[control];
    if (!match) throw new Error('Unknown expression control: ' + input.control);
    var fx = parade.addProperty(match);
    if (input.name) fx.name = input.name;
    if (input.value !== undefined && fx.numProperties > 0) {
      try { fx.property(1).setValue(input.value); } catch (e) {}
    }
    return { layer: layer.name, effect: fx.name, matchName: fx.matchName, index: fx.propertyIndex, control: control };
  },

  linkProperties: function (input) {
    var comp = aeBridgeComp(input);
    var srcLayer = aeBridgeLayer(comp, { layerName: input.sourceLayer });
    var dstLayer = aeBridgeLayer(comp, { layerName: input.targetLayer });
    aeBridgeProp(srcLayer, input.sourceProperty);
    var dstProp = aeBridgeProp(dstLayer, input.targetProperty);
    var escaped = String(srcLayer.name).replace(/"/g, '\\"');
    var expr = 'thisComp.layer("' + escaped + '").' + aeBridgeExprPath(input.sourceProperty);
    dstProp.expression = expr;
    return {
      source: { layer: srcLayer.name, property: input.sourceProperty },
      target: { layer: dstLayer.name, property: input.targetProperty },
      expression: dstProp.expression
    };
  },

  addEffect: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var parade = aeBridgeEffects(layer);
    if (!parade) throw new Error('Layer has no effect parade');
    var aliases = {
      'gaussian blur': 'ADBE Gaussian Blur 2', 'fast box blur': 'ADBE Fast Box Blur',
      'curves': 'ADBE CurvesCustom', 'levels': 'ADBE Levels', 'glow': 'ADBE Glow',
      'drop shadow': 'ADBE Drop Shadow', 'fractal noise': 'ADBE Fractal Noise'
    };
    var wanted = String(input.effect);
    var match = aliases[wanted.toLowerCase()] || wanted;
    var fx = parade.addProperty(match);
    return { layer: layer.name, name: fx.name, matchName: fx.matchName, index: fx.propertyIndex };
  },

  setEffectProperties: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var fx = aeBridgeEffect(layer, input.effect);
    if (!fx) throw new Error('Effect not found: ' + input.effect);
    var changed = [];
    var props = input.properties || [];
    for (var i = 0; i < props.length; i++) {
      var spec = props[i];
      var p = null;
      if (spec.index !== undefined && spec.index !== null && spec.index !== '') {
        p = fx.property(parseInt(spec.index, 10));
      } else if (spec.name !== undefined) {
        var wanted = String(spec.name).toLowerCase();
        for (var k = 1; k <= fx.numProperties; k++) {
          var candidate = fx.property(k);
          var cn = String(candidate.name || '').toLowerCase();
          var cm = String(candidate.matchName || '').toLowerCase();
          if (cn === wanted || cm === wanted || cn.indexOf(wanted) >= 0 || cm.indexOf(wanted) >= 0 || wanted.indexOf(cn) >= 0) {
            p = candidate;
            break;
          }
        }
      }
      if (!p) {
        var available = [];
        for (var m = 1; m <= fx.numProperties; m++) {
          available.push(m + ':' + fx.property(m).name + '(' + fx.property(m).matchName + ')');
        }
        throw new Error('Effect property not found: ' + (spec.name || spec.index) + '. Available: ' + available.join(', '));
      }
      p.setValue(spec.value);
      changed.push({ name: p.name, matchName: p.matchName, index: p.propertyIndex, value: aeBridgeReadProp(p) });
    }
    return { layer: layer.name, effect: fx.name, changed: changed };
  },

  setEffectKeyframe: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var fx = aeBridgeEffect(layer, input.effect);
    if (!fx) throw new Error('Effect not found: ' + input.effect);
    var spec = { name: input.property, index: input.propertyIndex };
    var prop = aeBridgeEffectProp(fx, spec);
    if (!prop) throw new Error('Effect property not found: ' + (input.property || input.propertyIndex));
    var list = input.keyframes || [];
    for (var i = 0; i < list.length; i++) prop.setValueAtTime(list[i].time, list[i].value);
    return { layer: layer.name, effect: fx.name, property: prop.name, numKeys: prop.numKeys };
  },

  setEffectExpression: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var fx = aeBridgeEffect(layer, input.effect);
    if (!fx) throw new Error('Effect not found: ' + input.effect);
    var spec = { name: input.property, index: input.propertyIndex };
    var prop = aeBridgeEffectProp(fx, spec);
    if (!prop) throw new Error('Effect property not found: ' + (input.property || input.propertyIndex));
    prop.expression = input.expression || '';
    return { layer: layer.name, effect: fx.name, property: prop.name, expression: prop.expression };
  },

  applyGradient: function (input) {
    throw new Error('applyGradient is disabled: ADBE Vector Graphic - Gradient crashes AE 26.5 (error 2). Add gradient fill manually in AE.');
  },

  setTrackMatte: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var matte = comp.layers.byName(input.matteLayerName);
    if (!matte) throw new Error('Matte layer not found: ' + input.matteLayerName);
    var modes = {
      alpha: 'ALPHA', alphaInverted: 'ALPHA_INVERTED',
      luma: 'LUMA', lumaInverted: 'LUMA_INVERTED', none: 'NO_TRACK_MATTE'
    };
    var mode = modes[input.mode];
    if (!mode || typeof TrackMatteType === 'undefined' || TrackMatteType[mode] === undefined) {
      throw new Error('Unknown track matte mode: ' + input.mode);
    }
    layer.trackMatteType = TrackMatteType[mode];
    return { layer: layer.name, matte: matte.name, mode: input.mode, note: 'matte type set; ensure matte layer is directly above target in AE' };
  },

  addMask: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var diag = [];
    var masks = null;
    var names = ['ADBE Mask Parade', 'Masks', '蒙版', '遮罩'];
    for (var i = 0; i < names.length; i++) {
      var p = null;
      try { p = layer.property(names[i]); } catch (e) { diag.push(names[i] + ':ERR'); }
      if (p) { diag.push(names[i] + ':OK(' + p.numProperties + ')'); if (!masks) masks = p; }
    }
    if (!masks) throw new Error('Mask parade not found. ' + diag.join(' | '));
    var mask = null;
    var lastErr = '';
    var addNames = ['Mask', '蒙版', 'ADBE Mask'];
    for (var a = 0; a < addNames.length; a++) {
      try { mask = masks.addProperty(addNames[a]); } catch (e2) { lastErr += "addProperty('" + addNames[a] + "'):" + e2.message + '; '; }
      if (mask) break;
    }
    if (!mask) throw new Error('Could not create mask. ' + lastErr + ' parade=' + diag.join('|'));
    mask.name = input.name || 'Mask';
    if (input.feather !== undefined) mask.feather = input.feather;
    if (input.opacity !== undefined) mask.opacity = input.opacity;
    if (input.mode) {
      var mm = String(input.mode).toUpperCase();
      if (typeof MaskMode !== 'undefined' && MaskMode[mm] !== undefined) mask.mode = MaskMode[mm];
    }
    return { layer: layer.name, mask: mask.name, mode: mask.mode, note: 'empty mask added; set path manually in AE' };
  },

  precompose: function (input) {
    var comp = aeBridgeComp(input);
    var indices = [];
    for (var i = 0; i < input.layerNames.length; i++) {
      var l = comp.layers.byName(input.layerNames[i]);
      if (!l) throw new Error('Layer not found: ' + input.layerNames[i]);
      indices.push(l.index);
    }
    indices.sort(function (a, b) { return b - a; });
    var newComp = comp.layers.precompose(indices, input.name, true);
    return { name: newComp.name, id: newComp.id, width: newComp.width, height: newComp.height };
  },

  parentLayer: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var parent = input.parentName ? comp.layers.byName(input.parentName) : null;
    if (input.parentName && !parent) throw new Error('Parent layer not found: ' + input.parentName);
    layer.parent = parent;
    return { layer: layer.name, parent: parent ? parent.name : null };
  },

  reorderLayer: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var target = comp.layers[input.index];
    if (!target) throw new Error('Invalid target index');
    if (layer.index < input.index) layer.moveAfter(target);
    else if (layer.index > input.index) layer.moveBefore(target);
    return { layer: layer.name, index: layer.index };
  },

  duplicateLayer: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var copy = layer.duplicate();
    return aeBridgeSummary(copy);
  },

  deleteLayer: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var name = layer.name;
    layer.remove();
    return { deleted: name };
  },

  trimLayer: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    if (input['in'] !== undefined) layer.inPoint = input['in'];
    if (input.out !== undefined) layer.outPoint = input.out;
    return aeBridgeSummary(layer);
  },

  setBlendingMode: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var mode = String(input.mode).toUpperCase();
    if (BlendingMode[mode] === undefined) throw new Error('Unknown blending mode: ' + input.mode);
    layer.blendingMode = BlendingMode[mode];
    return { layer: layer.name, blendingMode: input.mode };
  },

  exportFrame: function (input) {
    var comp = aeBridgeComp(input);
    var time = input.time || 0;
    var path = input.path;
    var tempFile = false;
    if (!path) {
      path = Folder.temp.fsName + '/ae-bridge-frame-' + Date.now() + '.png';
      tempFile = true;
    }
    var file = new File(path);
    if (file.parent && !file.parent.exists) file.parent.create();
    comp.saveFrameToPng(time, file);
    return {
      path: file.fsName, time: time, width: comp.width, height: comp.height,
      tempFile: tempFile, mimeType: 'image/png'
    };
  },

  buildLottery: function (input) {
    var name = input.name || 'Lottery_MCP';
    try { aeBridgeHandlers.deleteComp({ compositionName: name }); } catch (e) {}
    aeBridgeHandlers.createComp({ name: name, width: 1920, height: 1080, fps: 30, duration: 6 });
    var C = {
      bg: lotteryHex('#0d0e10'), grid: lotteryHex('#ffffff'), card: lotteryHex('#08090a'),
      cardLine: lotteryHex('#1d1e21'), dash: lotteryHex('#5d5f66'), orange: lotteryHex('#e56d3c'),
      gray: lotteryHex('#a7a7ad'), white: lotteryHex('#f5f5f7'), ring: lotteryHex('#7a7b80')
    };
    var x, y, i, w, h;

    lotterySolid(name, 'BG', { color: C.bg, width: 1920, height: 1080, duration: 6 });
    for (x = 240; x < 1920; x += 240) {
      lotterySolid(name, 'Grid_V_' + x, { color: C.grid, width: 2, height: 1080, duration: 6, opacity: 4, position: [x, 540] });
    }
    for (y = 180; y < 1080; y += 180) {
      lotterySolid(name, 'Grid_H_' + y, { color: C.grid, width: 1920, height: 2, duration: 6, opacity: 4, position: [960, y] });
    }

    var bx = 124, by = 227, bw = 791, bh = 474, dash = 40, gap = 24, di = 0;
    for (x = bx; x < bx + bw; x += dash + gap) {
      w = Math.min(dash, bx + bw - x);
      if (w <= 0) continue;
      di++;
      lotteryShape(name, 'Dash_T_' + di, { shape: 'rect', size: [w, 3], position: [x + w / 2, by], fill: C.dash }, lotteryFade(0, 0.7));
      lotteryShape(name, 'Dash_B_' + di, { shape: 'rect', size: [w, 3], position: [x + w / 2, by + bh], fill: C.dash }, lotteryFade(0, 0.7));
    }
    for (y = by; y < by + bh; y += dash + gap) {
      h = Math.min(dash, by + bh - y);
      if (h <= 0) continue;
      di++;
      lotteryShape(name, 'Dash_L_' + di, { shape: 'rect', size: [3, h], position: [bx, y + h / 2], fill: C.dash }, lotteryFade(0, 0.7));
      lotteryShape(name, 'Dash_R_' + di, { shape: 'rect', size: [3, h], position: [bx + bw, y + h / 2], fill: C.dash }, lotteryFade(0, 0.7));
    }

    var cards = [
      { n: 'Card_Square', g: '\u25A1', f: 'Segoe UI Symbol', s: 112, x: 272 },
      { n: 'Card_Question', g: '?', f: 'Arial-BoldMT', s: 126, x: 516 },
      { n: 'Card_Star', g: '\u2606', f: 'Segoe UI Symbol', s: 118, x: 760 }
    ];
    for (i = 0; i < cards.length; i++) {
      var t0 = 0.18 + i * 0.14;
      lotteryShape(name, cards[i].n, { shape: 'rect', size: [211, 389], position: [cards[i].x, 470], fill: C.card, stroke: C.cardLine, strokeWidth: 2 }, lotteryPop(t0, t0 + 0.35));
      lotteryText(name, cards[i].n + '_Glyph', cards[i].g, { fontSize: cards[i].s, font: cards[i].f, color: C.white, position: [cards[i].x, 455] }, lotteryPop(t0 + 0.12, t0 + 0.45));
    }

    lotteryShape(name, 'Sparkle_Circle', { shape: 'ellipse', size: [88, 88], position: [526, 263], fill: C.bg, stroke: C.orange, strokeWidth: 3 }, lotteryPop(0.55, 0.85));
    lotteryText(name, 'Sparkle_Icon', '\u2726', { fontSize: 46, font: 'Segoe UI Symbol', color: C.orange, position: [526, 261] }, lotteryPop(0.68, 0.95));
    lotteryShape(name, 'Slider_Line', { shape: 'rect', size: [6, 220], position: [942, 381], fill: C.dash }, lotteryFade(0.5, 1.0));
    lotteryShape(name, 'Slider_Knob', { shape: 'ellipse', size: [50, 50], position: [944, 293], fill: C.card, stroke: C.dash, strokeWidth: 3 }, lotteryPop(0.55, 0.9));
    lotteryShape(name, 'Slider_Handle', { shape: 'rect', size: [44, 71], position: [942, 497], fill: C.card, stroke: C.cardLine, strokeWidth: 2 }, lotteryFade(0.7, 1.1));
    lotteryShape(name, 'Divider', { shape: 'rect', size: [2, 690], position: [1040, 604], fill: C.dash }, lotteryFade(0.8, 1.2));

    var rings = [
      { n: 'Ring_Glow_1', d: 560, fill: C.orange, op: 6 },
      { n: 'Ring_Glow_2', d: 470, fill: C.orange, op: 10 },
      { n: 'Ring_Outer', d: 516, stroke: C.ring, w: 2, op: 70 },
      { n: 'Ring_Orange_1', d: 462, stroke: C.orange, w: 2, op: 95 },
      { n: 'Ring_Orange_2', d: 338, stroke: C.orange, w: 2, op: 95 },
      { n: 'Bullseye', d: 124, fill: C.orange, op: 100 }
    ];
    for (i = 0; i < rings.length; i++) {
      var ropts = { shape: 'ellipse', size: [rings[i].d, rings[i].d], position: [1538, 487] };
      if (rings[i].fill) ropts.fill = rings[i].fill;
      if (rings[i].stroke) ropts.stroke = rings[i].stroke;
      if (rings[i].w !== undefined) ropts.strokeWidth = rings[i].w;
      var rt = 0.9 + i * 0.12;
      lotteryShape(name, rings[i].n, ropts, {
        opacity: [[rt, 0], [rt + 0.25, rings[i].op]],
        scale: [[rt, [70, 70, 100]], [rt + 0.35, [105, 105, 100]], [rt + 0.5, [100, 100, 100]]]
      });
    }

    lotteryShape(name, 'Arrow_Line', { shape: 'rect', size: [285, 5], position: [1244, 487], anchorPoint: [-142.5, 0], fill: C.white }, {
      opacity: [[1.35, 0], [1.5, 100]], scale: [[1.35, [0, 100, 100]], [2.05, [100, 100, 100]]]
    });
    lotteryText(name, 'Arrow_Chevrons', '\u00BB', { fontSize: 78, font: 'Arial-BoldMT', color: C.orange, position: [1192, 484] }, lotteryFade(1.35, 1.65));
    lotteryText(name, 'Title_Lottery', 'Lottery', { fontSize: 122, font: 'Arial-BoldMT', color: C.gray, position: [517, 866] }, {
      opacity: [[0.3, 0], [0.7, 100]], position: [[0.3, [517, 920]], [0.7, [517, 866]]]
    });
    lotteryText(name, 'Title_Direction', 'Direction', { fontSize: 122, font: 'Arial-BoldMT', color: C.white, position: [1550, 862] }, {
      opacity: [[1.7, 0], [2.1, 100]], position: [[1.7, [1550, 916]], [2.1, [1550, 862]]]
    });
    lotteryShape(name, 'Underline', { shape: 'rect', size: [457, 11], position: [1324, 958], anchorPoint: [-228.5, 0], fill: C.orange }, {
      scale: [[2.1, [0, 100, 100]], [2.65, [100, 100, 100]]]
    });

    var comp = aeBridgeComp({ compositionName: name });
    return { name: comp.name, width: comp.width, height: comp.height, fps: comp.frameRate, duration: comp.duration, layers: comp.numLayers };
  },

  getProjectInfo: function () {
    var proj = app.project;
    var comps = 0, footage = 0, folders = 0;
    for (var i = 1; i <= proj.numItems; i++) {
      var item = proj.item(i);
      if (item instanceof CompItem) comps++;
      else if (item instanceof FootageItem) footage++;
      else if (item instanceof FolderItem) folders++;
    }
    return {
      numItems: proj.numItems,
      numComps: comps,
      numFootage: footage,
      numFolders: folders,
      activeItem: proj.activeItem ? { name: proj.activeItem.name, type: proj.activeItem.typeName } : null,
      projectPath: proj.file ? proj.file.fsName : null
    };
  },

  listComps: function () {
    var out = [];
    for (var i = 1; i <= app.project.numItems; i++) {
      var item = app.project.item(i);
      if (!(item instanceof CompItem)) continue;
      out.push({ name: item.name, width: item.width, height: item.height, fps: item.frameRate, duration: item.duration, layers: item.numLayers });
    }
    return { comps: out };
  },

  listFootage: function () {
    var out = [];
    for (var i = 1; i <= app.project.numItems; i++) {
      var item = app.project.item(i);
      if (!(item instanceof FootageItem)) continue;
      out.push({ name: item.name, id: item.id });
    }
    return { footage: out };
  },

  saveProject: function (input) {
    if (input.path) app.project.save(new File(input.path));
    else app.project.save();
    return { saved: app.project.file ? app.project.file.fsName : true };
  },

  setCompDuration: function (input) {
    var comp = aeBridgeComp(input);
    comp.duration = input.duration;
    return { name: comp.name, duration: comp.duration };
  },

  setCompFps: function (input) {
    var comp = aeBridgeComp(input);
    comp.frameRate = input.fps;
    return { name: comp.name, fps: comp.frameRate };
  },

  setCompBg: function (input) {
    var comp = aeBridgeComp(input);
    var c = input.color || [0, 0, 0];
    comp.bgColor = [c[0], c[1], c[2]];
    return { name: comp.name, bg: comp.bgColor };
  },

  setLayerName: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.name = input.name;
    return { layer: layer.name };
  },

  setLayerLabel: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.label = input.label;
    return { layer: layer.name, label: layer.label };
  },

  setLayerEnabled: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.enabled = !!input.enabled;
    return { layer: layer.name, enabled: layer.enabled };
  },

  setLayerSolo: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.solo = !!input.enabled;
    return { layer: layer.name, solo: layer.solo };
  },

  setLayerShy: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.shy = !!input.enabled;
    return { layer: layer.name, shy: layer.shy };
  },

  setLayer3D: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.threeDLayer = !!input.enabled;
    return { layer: layer.name, threeDLayer: layer.threeDLayer };
  },

  setLayerStartTime: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.startTime = input.time;
    return { layer: layer.name, startTime: layer.startTime };
  },

  addCamera: function (input) {
    var comp = aeBridgeComp(input);
    var pos = input.position || [comp.width / 2, comp.height / 2, -500];
    var layer = comp.layers.addCamera(input.name || 'Camera', pos);
    if (input.zoom) { try { layer.property('ADBE Camera Options Group').property('ADBE Camera Zoom').setValue(input.zoom); } catch (e) {} }
    return aeBridgeSummary(layer);
  },

  addLight: function (input) {
    var comp = aeBridgeComp(input);
    var pos = input.position || [comp.width / 2, comp.height / 2, -100];
    var layer = comp.layers.addLight(input.name || 'Light', pos);
    return aeBridgeSummary(layer);
  },

  deleteComp: function (input) {
    var comp = aeBridgeComp(input);
    var name = comp.name;
    comp.remove();
    return { deleted: name };
  },

  duplicateComp: function (input) {
    var comp = aeBridgeComp(input);
    var copy = comp.duplicate();
    if (input.newName) copy.name = input.newName;
    return { source: comp.name, name: copy.name, id: copy.id, width: copy.width, height: copy.height, fps: copy.frameRate, duration: copy.duration, layers: copy.numLayers };
  },

  deleteFootageByName: function (input) {
    var proj = app.project;
    var prefix = input.prefix || '';
    var exact = input.name || '';
    var removed = [];
    for (var i = proj.numItems; i >= 1; i--) {
      var item = proj.item(i);
      if (!(item instanceof FootageItem)) continue;
      if (exact ? item.name === exact : (prefix && item.name.indexOf(prefix) === 0)) {
        removed.push(item.name);
        try { item.remove(); } catch (e) {}
      }
    }
    return { removed: removed.length, names: removed };
  },

  getProjectItems: function () {
    var out = [];
    for (var i = 1; i <= app.project.numItems; i++) {
      var item = app.project.item(i);
      out.push({
        name: item.name,
        type: item.typeName,
        folder: item.parentFolder ? item.parentFolder.name : null
      });
    }
    return { items: out };
  },

  createFolder: function (input) {
    var folder = app.project.items.addFolder(input.name || 'Folder');
    return { name: folder.name, id: folder.id };
  },

  moveItemToFolder: function (input) {
    var item = aeBridgeFindItem(input.itemName);
    var folder = aeBridgeFindItem(input.folderName);
    item.parentFolder = folder;
    return { item: item.name, folder: folder.name };
  },

  renameItem: function (input) {
    var item = aeBridgeFindItem(input.itemName);
    item.name = input.newName;
    return { item: item.name };
  },

  duplicateItem: function (input) {
    var item = aeBridgeFindItem(input.itemName);
    var copy = item.duplicate();
    if (input.newName) copy.name = input.newName;
    return { source: item.name, name: copy.name, type: copy.typeName };
  },

  deleteItem: function (input) {
    var item = aeBridgeFindItem(input.itemName);
    var name = item.name;
    item.remove();
    return { deleted: name };
  },

  replaceFootage: function (input) {
    var item = aeBridgeFindItem(input.itemName);
    if (!(item instanceof FootageItem)) throw new Error('Not a footage item: ' + item.name);
    var file = new File(input.path);
    if (!file.exists) throw new Error('File not found: ' + input.path);
    item.replace(file);
    return { item: item.name, path: file.fsName };
  },

  getFootageInfo: function (input) {
    var item = aeBridgeFindItem(input.itemName);
    if (!(item instanceof FootageItem)) throw new Error('Not a footage item: ' + item.name);
    var info = { name: item.name, id: item.id, type: item.typeName };
    try { info.path = item.mainSource.file.fsName; } catch (e) {}
    try { info.width = item.width; info.height = item.height; } catch (e2) {}
    return info;
  },

  setActiveComp: function (input) {
    var comp = aeBridgeComp(input);
    comp.openInViewer();
    return { active: comp.name };
  },

  setWorkArea: function (input) {
    var comp = aeBridgeComp(input);
    if (input.start !== undefined) comp.workareaStart = input.start;
    if (input.duration !== undefined) comp.workareaDuration = input.duration;
    return { name: comp.name, start: comp.workareaStart, duration: comp.workareaDuration };
  },

  setCompResolution: function (input) {
    var comp = aeBridgeComp(input);
    var f = parseInt(input.factor || 1, 10);
    comp.resolutionFactor = [f, f];
    return { name: comp.name, resolutionFactor: comp.resolutionFactor };
  },

  getSelectedLayers: function () {
    var comp = aeBridgeComp({});
    var out = [];
    for (var i = 1; i <= comp.numLayers; i++) {
      if (comp.layers[i].selected) out.push(aeBridgeSummary(comp.layers[i]));
    }
    return { comp: comp.name, layers: out };
  },

  selectLayer: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.selected = true;
    return { selected: layer.name };
  },

  deselectAll: function () {
    var comp = aeBridgeComp({});
    for (var i = 1; i <= comp.numLayers; i++) comp.layers[i].selected = false;
    return { comp: comp.name, selected: 0 };
  },

  setLayerAudioEnabled: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.audioEnabled = !!input.enabled;
    return { layer: layer.name, audioEnabled: layer.audioEnabled };
  },

  setLayerGuide: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.guideLayer = !!input.enabled;
    return { layer: layer.name, guideLayer: layer.guideLayer };
  },

  setLayerTimeRemap: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.timeRemapEnabled = !!input.enabled;
    return { layer: layer.name, timeRemapEnabled: layer.timeRemapEnabled };
  },

  setLayerQuality: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    layer.quality = input.quality;
    return { layer: layer.name, quality: layer.quality };
  },

  addLayerMarker: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var markerProp = layer.property('ADBE Marker');
    var marker = new MarkerValue(input.comment || '');
    markerProp.setValueAtTime(input.time || 0, marker);
    return { layer: layer.name, time: input.time || 0, comment: input.comment || '' };
  },

  getLayerMarkers: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = layer.property('ADBE Marker');
    var markers = [];
    for (var i = 1; i <= prop.numKeys; i++) {
      var v = prop.keyValue(i);
      markers.push({ index: i, time: prop.keyTime(i), comment: v.comment || '' });
    }
    return { layer: layer.name, markers: markers };
  },

  removeEffect: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var fx = aeBridgeEffect(layer, input.effect);
    if (!fx) throw new Error('Effect not found: ' + input.effect);
    var name = fx.name;
    fx.remove();
    return { layer: layer.name, removed: name };
  },

  duplicateEffect: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var fx = aeBridgeEffect(layer, input.effect);
    if (!fx) throw new Error('Effect not found: ' + input.effect);
    var copy = fx.duplicate();
    return { layer: layer.name, source: fx.name, copy: copy.name, index: copy.propertyIndex };
  },

  setEffectEnabled: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var fx = aeBridgeEffect(layer, input.effect);
    if (!fx) throw new Error('Effect not found: ' + input.effect);
    fx.enabled = !!input.enabled;
    return { layer: layer.name, effect: fx.name, enabled: fx.enabled };
  },

  getEffectProperties: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var fx = aeBridgeEffect(layer, input.effect);
    if (!fx) throw new Error('Effect not found: ' + input.effect);
    var props = [];
    for (var i = 1; i <= fx.numProperties; i++) {
      var p = fx.property(i);
      props.push({
        name: p.name,
        matchName: p.matchName,
        index: p.propertyIndex,
        value: aeBridgeReadProp(p),
        canKey: p.canSetExpression
      });
    }
    return { layer: layer.name, effect: fx.name, properties: props };
  },

  getAEVersion: function () {
    return { version: app.version };
  },

  getProjectPath: function () {
    return { path: app.project.file ? app.project.file.fsName : null };
  },

  getActiveCompName: function () {
    var comp = aeBridgeComp({});
    return { name: comp.name };
  },

  getCompInfo: function (input) {
    var comp = aeBridgeComp(input);
    return {
      name: comp.name,
      width: comp.width,
      height: comp.height,
      fps: comp.frameRate,
      duration: comp.duration,
      layers: comp.numLayers,
      bgColor: aeBridgeReadProp(comp.bgColor)
    };
  },

  getLayerNames: function (input) {
    var comp = aeBridgeComp(input);
    var names = [];
    for (var i = 1; i <= comp.numLayers; i++) names.push(comp.layers[i].name);
    return { comp: comp.name, names: names };
  },

  getLayerInfo: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var info = aeBridgeSummary(layer);
    try { info.label = layer.label; } catch (e) {}
    try { info.enabled = layer.enabled; } catch (e2) {}
    try { info.solo = layer.solo; } catch (e3) {}
    try { info.shy = layer.shy; } catch (e4) {}
    try { info.threeDLayer = layer.threeDLayer; } catch (e5) {}
    try { info.startTime = layer.startTime; } catch (e6) {}
    return info;
  },

  setTextStroke: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    if (!(layer instanceof TextLayer)) throw new Error('Layer is not a text layer');
    var docProp = aeBridgeTextDocProp(layer);
    var doc = docProp.value;
    doc.applyStroke = !!input.enabled;
    if (input.color) doc.strokeColor = input.color;
    if (input.width !== undefined) doc.strokeWidth = input.width;
    docProp.setValue(doc);
    return aeBridgeSummary(layer);
  },

  setTextLeading: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    if (!(layer instanceof TextLayer)) throw new Error('Layer is not a text layer');
    var docProp = aeBridgeTextDocProp(layer);
    var doc = docProp.value;
    doc.leading = input.leading;
    docProp.setValue(doc);
    return aeBridgeSummary(layer);
  },

  setTextBaselineShift: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    if (!(layer instanceof TextLayer)) throw new Error('Layer is not a text layer');
    var docProp = aeBridgeTextDocProp(layer);
    var doc = docProp.value;
    doc.baselineShift = input.shift;
    docProp.setValue(doc);
    return aeBridgeSummary(layer);
  },

  addShapePath: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var root = aeBridgeShapeRoot(layer);
    if (!root) throw new Error('Shape root not found');
    var group = root.addProperty('ADBE Vector Shape - Group');
    var prop = group.property('ADBE Vector Shape');
    var shape = prop.value;
    if (input.vertices) shape.vertices = input.vertices;
    if (input.inTangents) shape.inTangents = input.inTangents;
    if (input.outTangents) shape.outTangents = input.outTangents;
    shape.closed = !!input.closed;
    prop.setValue(shape);
    return aeBridgeSummary(layer);
  },

  deleteShapePath: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var root = aeBridgeShapeRoot(layer);
    if (!root) throw new Error('Shape root not found');
    var groups = [];
    aeBridgeFindShapePathGroup(root, groups);
    var idx = parseInt(input.index || 1, 10);
    if (idx <= 0 || idx > groups.length) throw new Error('Shape path index out of range: ' + idx + '/' + groups.length);
    groups[idx - 1].remove();
    return { layer: layer.name, removedIndex: idx, remaining: groups.length - 1 };
  },

  setShapeFill: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeFindShapeProp(layer, 'ADBE Vector Graphic - Fill');
    if (!prop) throw new Error('Shape fill not found on layer: ' + layer.name);
    if (input.color) prop.property('ADBE Vector Fill Color').setValue(input.color);
    if (input.opacity !== undefined) prop.property('ADBE Vector Fill Opacity').setValue(input.opacity);
    return aeBridgeSummary(layer);
  },

  setShapeStroke: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeFindShapeProp(layer, 'ADBE Vector Graphic - Stroke');
    if (!prop) throw new Error('Shape stroke not found on layer: ' + layer.name);
    if (input.color) prop.property('ADBE Vector Stroke Color').setValue(input.color);
    if (input.width !== undefined) prop.property('ADBE Vector Stroke Width').setValue(input.width);
    if (input.opacity !== undefined) prop.property('ADBE Vector Stroke Opacity').setValue(input.opacity);
    return aeBridgeSummary(layer);
  },

  setShapeOpacity: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeFindShapeProp(layer, 'ADBE Vector Graphic - Fill');
    if (!prop) throw new Error('Shape fill not found on layer: ' + layer.name);
    prop.property('ADBE Vector Fill Opacity').setValue(input.opacity);
    return aeBridgeSummary(layer);
  },

  setShapeStrokeWidth: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeFindShapeProp(layer, 'ADBE Vector Graphic - Stroke');
    if (!prop) throw new Error('Shape stroke not found on layer: ' + layer.name);
    prop.property('ADBE Vector Stroke Width').setValue(input.width);
    return aeBridgeSummary(layer);
  },

  setShapeStrokeColor: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeFindShapeProp(layer, 'ADBE Vector Graphic - Stroke');
    if (!prop) throw new Error('Shape stroke not found on layer: ' + layer.name);
    prop.property('ADBE Vector Stroke Color').setValue(input.color);
    return aeBridgeSummary(layer);
  },

  setShapeFillColor: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeFindShapeProp(layer, 'ADBE Vector Graphic - Fill');
    if (!prop) throw new Error('Shape fill not found on layer: ' + layer.name);
    prop.property('ADBE Vector Fill Color').setValue(input.color);
    return aeBridgeSummary(layer);
  },

  setShapePosition: function (input) {
    return aeBridgeHandlers.setTransform({ compositionName: input.compositionName, layerName: input.layerName, position: input.position });
  },

  setShapeRotation: function (input) {
    return aeBridgeHandlers.setTransform({ compositionName: input.compositionName, layerName: input.layerName, rotation: input.rotation });
  },

  setShapeScale: function (input) {
    return aeBridgeHandlers.setTransform({ compositionName: input.compositionName, layerName: input.layerName, scale: input.scale });
  },

  setShapeAnchorPoint: function (input) {
    return aeBridgeHandlers.setTransform({ compositionName: input.compositionName, layerName: input.layerName, anchorPoint: input.anchorPoint });
  },

  setShapeRect: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeFindShapeProp(layer, 'ADBE Vector Shape - Rect');
    if (!prop) throw new Error('Shape rect not found on layer: ' + layer.name);
    if (input.size) prop.property('ADBE Vector Rect Size').setValue(input.size);
    if (input.pos) prop.property('ADBE Vector Rect Position').setValue(input.pos);
    return aeBridgeSummary(layer);
  },

  setShapeEllipse: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeFindShapeProp(layer, 'ADBE Vector Shape - Ellipse');
    if (!prop) throw new Error('Shape ellipse not found on layer: ' + layer.name);
    if (input.size) prop.property('ADBE Vector Ellipse Size').setValue(input.size);
    if (input.pos) prop.property('ADBE Vector Ellipse Position').setValue(input.pos);
    return aeBridgeSummary(layer);
  },

  setShapePath: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var root = aeBridgeShapeRoot(layer);
    if (!root) throw new Error('Shape root not found');
    var groups = [];
    aeBridgeFindShapePathGroup(root, groups);
    var idx = parseInt(input.index || 1, 10);
    if (idx <= 0 || idx > groups.length) throw new Error('Shape path index out of range: ' + idx + '/' + groups.length);
    var group = groups[idx - 1];
    var prop = group.property('ADBE Vector Shape');
    var shape = prop.value;
    if (input.vertices) shape.vertices = input.vertices;
    if (input.inTangents) shape.inTangents = input.inTangents;
    if (input.outTangents) shape.outTangents = input.outTangents;
    if (input.closed !== undefined) shape.closed = !!input.closed;
    prop.setValue(shape);
    return { layer: layer.name, index: idx, vertices: aeBridgeVecPoints(shape.vertices) };
  }
};

function aeBridgeCall(payloadJson) {
  try {
    var req = JSON.parse(payloadJson);
    var handler = aeBridgeHandlers[req.tool];
    if (!handler) return aeBridgeFail('Unknown tool: ' + req.tool);
    return aeBridgeOk(handler(req.input || {}));
  } catch (e) {
    return aeBridgeFail(e && e.stack ? e.stack : e);
  }
}

aeBridgeVersion;
