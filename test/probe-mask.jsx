/* Run in AE via File > Scripts > Run Script File...
 * Probes the correct addProperty argument for creating a mask. */
var out = [];
function p(s) { out.push(String(s)); }
function desc(o) { return o ? 'object(' + (o.name || o.constructor.name || '?') + ')' : 'null'; }

var comp = app.project.activeItem;
p('activeItem=' + (comp ? comp.name : 'none'));
if (!(comp instanceof CompItem)) {
  p('ERROR: no active comp');
} else {
  var layer = comp.layers[1];
  p('layer=' + layer.name + ' type=' + (layer instanceof AVLayer ? 'AVLayer' : 'other'));
  var parade = null;
  try { parade = layer.property('ADBE Mask Parade'); } catch (e) { p('parade err: ' + e.message); }
  p('parade=' + desc(parade) + ' num=' + (parade ? parade.numProperties : -1));

  var candidates = [
    ['string ADBE Mask', 'ADBE Mask'],
    ['string Mask', 'Mask'],
    ['number 1', 1],
    ['no arg', '__NOARG__'],
    ['empty array', []]
  ];
  for (var i = 0; i < candidates.length; i++) {
    var label = candidates[i][0];
    var arg = candidates[i][1];
    var before = parade ? parade.numProperties : -1;
    var made = null;
    try {
      if (arg === '__NOARG__') { made = parade.addProperty(); }
      else { made = parade.addProperty(arg); }
      p(label + ' => OK made=' + desc(made) + ' num ' + before + '->' + parade.numProperties);
      if (made) { try { made.name = 'Probe_' + i; made.remove(); p('  created+removed ok'); } catch (e6) { p('  remove err: ' + e6.message); } }
    } catch (e) {
      p(label + ' => ERR: ' + e.message);
    }
  }
  var globals = ['MaskShape', 'MaskProperty', 'Shape', 'Mask'];
  for (var g = 0; g < globals.length; g++) {
    p('typeof ' + globals[g] + ' = ' + (typeof this[globals[g]]));
  }
}

var f = new File('~/ae-bridge-mask-probe.txt');
f.open('w');
f.write(out.join('\n'));
f.close();
