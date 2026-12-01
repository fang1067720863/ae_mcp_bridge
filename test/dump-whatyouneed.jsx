/* Run in AE via File > Scripts > Run Script File...
 * Dumps full structure of WhatYouNeed comp to ~/ae-bridge-whatyouneed.json */
function safe(fn, fallback) { try { return fn(); } catch (e) { return fallback; } }
function val(p) {
  if (!p) return null;
  return safe(function () {
    var v = p.value;
    if (v && typeof v === 'object' && v.length !== undefined) {
      var a = [];
      for (var k = 0; k < v.length; k++) a.push(v[k]);
      return a;
    }
    return v;
  }, null);
}
function propOf(layer, match, display) {
  var tr = safe(function () { return layer.property('ADBE Transform Groups'); }, null)
        || safe(function () { return layer.property('Transform'); }, null)
        || safe(function () { return layer.property('变换'); }, null);
  if (!tr) return null;
  return safe(function () { return tr.property(match); }, null)
      || safe(function () { return display ? tr.property(display) : null; }, null);
}
function keyframesOf(p) {
  if (!p) return [];
  var keys = [];
  for (var i = 1; i <= safe(function(){return p.numKeys;},0); i++) {
    keys.push({
      index: i,
      time: safe(function(){return Math.round(p.keyTime(i)*1000)/1000;}, 0),
      value: safe(function(){return val({value: p.keyValue(i)});}, null)
    });
  }
  return keys;
}
function trInfo(layer) {
  var names = [
    ['position','ADBE Position','位置'],
    ['scale','ADBE Scale','缩放'],
    ['rotation','ADBE Rotate Z','旋转'],
    ['opacity','ADBE Opacity','不透明度'],
    ['anchor','ADBE Anchor Point','锚点']
  ];
  var out = {};
  for (var i = 0; i < names.length; i++) {
    var p = propOf(layer, names[i][1], names[i][2]);
    out[names[i][0]] = {
      value: val(p),
      keys: keyframesOf(p),
      expression: safe(function(){return p.expression;}, '')
    };
  }
  return out;
}
function shapeInfo(layer) {
  var root = safe(function(){return layer.property('ADBE Root Vectors Group');}, null)
          || safe(function(){return layer.property('Contents');}, null)
          || safe(function(){return layer.property('内容');}, null);
  if (!root) return [];
  var groups = [];
  for (var g = 1; g <= root.numProperties; g++) {
    var grp = root.property(g);
    var gi = { name: safe(function(){return grp.name;}, ''), items: [] };
    for (var k = 1; k <= grp.numProperties; k++) {
      var it = grp.property(k);
      var item = { matchName: safe(function(){return it.matchName;}, ''), type: '' };
      if (it.matchName === 'ADBE Vector Shape - Rect') {
        item.type = 'rect';
        item.size = safe(function(){return val(it.property('ADBE Vector Rect Size'));}, null);
        item.position = safe(function(){return val(it.property('ADBE Vector Rect Position'));}, null);
      } else if (it.matchName === 'ADBE Vector Shape - Ellipse') {
        item.type = 'ellipse';
        item.size = safe(function(){return val(it.property('ADBE Vector Ellipse Size'));}, null);
        item.position = safe(function(){return val(it.property('ADBE Vector Ellipse Position'));}, null);
      } else if (it.matchName === 'ADBE Vector Graphic - Fill') {
        item.type = 'fill';
        item.color = safe(function(){return val(it.property('ADBE Vector Fill Color'));}, null);
        item.opacity = safe(function(){return val(it.property('ADBE Vector Fill Opacity'));}, null);
      } else if (it.matchName === 'ADBE Vector Graphic - Stroke') {
        item.type = 'stroke';
        item.color = safe(function(){return val(it.property('ADBE Vector Stroke Color'));}, null);
        item.width = safe(function(){return val(it.property('ADBE Vector Stroke Width'));}, null);
        item.opacity = safe(function(){return val(it.property('ADBE Vector Stroke Opacity'));}, null);
      } else if (it.matchName === 'ADBE Vector Shape - Group') {
        item.type = 'path';
        item.path = safe(function(){ var s = it.property('ADBE Vector Shape').value; return {vertices: s.vertices, closed: s.closed}; }, null);
      } else {
        item.type = 'other';
      }
      gi.items.push(item);
    }
    groups.push(gi);
  }
  return groups;
}
function textInfo(layer) {
  var docProp = safe(function(){return layer.property('ADBE Text Properties').property('ADBE Text Document');}, null)
             || safe(function(){return layer.property('Text').property('ADBE Text Document');}, null);
  if (!docProp) return null;
  var d = docProp.value;
  return {
    text: safe(function(){return d.text;}, ''),
    fontSize: safe(function(){return d.fontSize;}, 0),
    font: safe(function(){return d.font;}, ''),
    fillColor: safe(function(){var c=d.fillColor; return c ? (c.length ? [c[0],c[1],c[2]] : null) : null;}, null),
    justification: safe(function(){return d.justification;}, 0),
    tracking: safe(function(){return d.tracking;}, 0)
  };
}

var comp = null;
for (var i = 1; i <= app.project.numItems; i++) {
  var item = app.project.item(i);
  if (item instanceof CompItem && item.name === 'WhatYouNeed') { comp = item; break; }
}
var result = {};
if (!comp) {
  result.error = 'WhatYouNeed not found';
} else {
  result.comp = {
    name: comp.name, width: comp.width, height: comp.height,
    fps: comp.frameRate, duration: comp.duration,
    bgColor: safe(function(){var c=comp.backgroundColor; return c?[c[0],c[1],c[2]]:null;}, null)
  };
  var layers = [];
  for (var j = 1; j <= comp.numLayers; j++) {
    var l = comp.layers[j];
    var type = 'other';
    if (safe(function(){return l instanceof TextLayer;}, false)) type = 'text';
    else if (safe(function(){return l instanceof ShapeLayer;}, false)) type = 'shape';
    else if (safe(function(){return l instanceof CameraLayer;}, false)) type = 'camera';
    else if (safe(function(){return l instanceof AVLayer;}, false)) type = 'av';
    layers.push({
      index: j, name: l.name, type: type,
      inPoint: safe(function(){return Math.round(l.inPoint*1000)/1000;}, 0),
      outPoint: safe(function(){return Math.round(l.outPoint*1000)/1000;}, 0),
      parent: safe(function(){return l.parent ? l.parent.name : null;}, null),
      blendingMode: safe(function(){return l.blendingMode;}, 0),
      transform: trInfo(l),
      shapes: type === 'shape' ? shapeInfo(l) : [],
      text: type === 'text' ? textInfo(l) : null
    });
  }
  result.layers = layers;
}
var f = new File('~/ae-bridge-whatyouneed.json');
f.open('w');
f.write(JSON.stringify(result));
f.close();
