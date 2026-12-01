/* Dumps detailed shape structure with nested groups. */
function safe(fn, fb) { try { return fn(); } catch (e) { return fb; } }
function val(p) {
  if (!p) return null;
  return safe(function () {
    var v = p.value;
    if (v && typeof v === 'object' && v.length !== undefined) {
      var a=[]; for (var k=0;k<v.length;k++) a.push(v[k]); return a;
    }
    return v;
  }, null);
}
function walkGroup(grp, out) {
  for (var k = 1; k <= grp.numProperties; k++) {
    var it = grp.property(k);
    var mn = safe(function(){return it.matchName;}, '');
    if (mn === 'ADBE Vectors Group' || mn === 'ADBE Vector Materials Group') {
      walkGroup(it, out);
    } else if (mn === 'ADBE Vector Shape - Rect') {
      out.push({ type:'rect', size: val(it.property('ADBE Vector Rect Size')), pos: val(it.property('ADBE Vector Rect Position')) });
    } else if (mn === 'ADBE Vector Shape - Ellipse') {
      out.push({ type:'ellipse', size: val(it.property('ADBE Vector Ellipse Size')), pos: val(it.property('ADBE Vector Ellipse Position')) });
    } else if (mn === 'ADBE Vector Graphic - Fill') {
      out.push({ type:'fill', color: val(it.property('ADBE Vector Fill Color')), opacity: val(it.property('ADBE Vector Fill Opacity')) });
    } else if (mn === 'ADBE Vector Graphic - Stroke') {
      out.push({ type:'stroke', color: val(it.property('ADBE Vector Stroke Color')), width: val(it.property('ADBE Vector Stroke Width')), opacity: val(it.property('ADBE Vector Stroke Opacity')) });
    } else if (mn === 'ADBE Vector Shape - Group') {
      out.push({ type:'path', path: safe(function(){var s=it.property('ADBE Vector Shape').value; return {vertices:s.vertices, closed:s.closed};}, null) });
    } else if (mn === 'ADBE Vector Transform Group') {
      out.push({ type:'xform', position: val(it.property('ADBE Vector Position')), scale: val(it.property('ADBE Vector Scale')), rotation: val(it.property('ADBE Vector Rotation')), anchor: val(it.property('ADBE Vector Anchor')) });
    }
  }
}
var comp = null;
for (var i=1;i<=app.project.numItems;i++) {
  var item = app.project.item(i);
  if (item instanceof CompItem && item.name === 'WhatYouNeed') { comp = item; break; }
}
var result = {};
if (comp) {
  for (var j=1;j<=comp.numLayers;j++) {
    var l = comp.layers[j];
    if (!(l instanceof ShapeLayer)) continue;
    var root = safe(function(){return l.property('ADBE Root Vectors Group');}, null);
    if (!root) continue;
    var items = [];
    for (var g=1;g<=root.numProperties;g++) walkGroup(root.property(g), items);
    result[l.name] = items;
  }
}
var f = new File('~/ae-bridge-shapes2.json');
f.open('w'); f.write(JSON.stringify(result)); f.close();
