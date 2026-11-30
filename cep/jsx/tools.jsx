/*
 * ae-bridge JSX tool library  v0.1.0
 * Entry point: aeBridgeCall(payloadJsonString) -> JSON string {ok,data|error}
 * Loaded via CEP manifest <ScriptPath> and/or $.evalFile().
 */

var aeBridgeVersion = '0.1.0';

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
function aeBridgeSetEase(prop, index, value, easeOut, easeIn) {
  if (easeOut === undefined && easeIn === undefined) return;
  var dims = (value && value.length !== undefined) ? value.length : 1;
  var out = [], inn = [];
  for (var i = 0; i < dims; i++) {
    out.push(new KeyframeEase(easeOut === undefined ? 0 : easeOut, 33));
    inn.push(new KeyframeEase(easeIn === undefined ? 0 : easeIn, 33));
  }
  prop.setTemporalEaseAtKey(index, out, inn);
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
    var list = input.keyframes || [];
    for (var i = 0; i < list.length; i++) {
      var k = list[i];
      var value = k.value === undefined ? prop.value : k.value;
      prop.setValueAtTime(k.time, value);
      aeBridgeSetEase(prop, aeBridgeKeyIndex(prop, k.time), value, k.easeOut, k.easeIn);
    }
    return { layer: layer.name, property: input.property, numKeys: prop.numKeys };
  },

  setKeyframeEase: function (input) {
    var comp = aeBridgeComp(input);
    var layer = aeBridgeLayer(comp, input);
    var prop = aeBridgeProp(layer, input.property);
    var idx = aeBridgeKeyIndexAt(prop, input.time, input.keyIndex);
    if (idx < 1 || idx > prop.numKeys) throw new Error('Invalid keyframe index: ' + idx);
    var value = prop.keyValue(idx);
    var dims = (value && value.length !== undefined) ? value.length : 1;
    var out = [], inn = [];
    for (var i = 0; i < dims; i++) {
      out.push(new KeyframeEase(input.speedOut === undefined ? 0 : input.speedOut, input.influenceOut === undefined ? 33 : input.influenceOut));
      inn.push(new KeyframeEase(input.speedIn === undefined ? 0 : input.speedIn, input.influenceIn === undefined ? 33 : input.influenceIn));
    }
    prop.setTemporalEaseAtKey(idx, out, inn);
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

  deleteComp: function (input) {
    var comp = aeBridgeComp(input);
    var name = comp.name;
    comp.remove();
    return { deleted: name };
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
