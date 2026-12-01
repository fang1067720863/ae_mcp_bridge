/* Run in AE via File > Scripts > Run Script File...
 * Lists all comps and footage items in the current project. */
var out = [];
function p(s) { out.push(String(s)); }
var proj = app.project;
p('project=' + (proj ? proj.name : 'none'));
if (proj) {
  p('numItems=' + proj.numItems);
  for (var i = 1; i <= proj.numItems; i++) {
    var item = proj.item(i);
    var kind = 'other';
    try {
      if (item instanceof CompItem) kind = 'COMP';
      else if (item instanceof FootageItem) kind = 'FOOTAGE';
      else if (item instanceof FolderItem) kind = 'FOLDER';
    } catch (e) {}
    var extra = '';
    if (kind === 'COMP') extra = ' ' + item.width + 'x' + item.height + ' ' + item.frameRate + 'fps ' + item.duration + 's layers=' + item.numLayers;
    if (kind === 'FOLDER') extra = ' items=' + item.numItems;
    p(i + '. [' + kind + '] ' + item.name + extra);
    if (kind === 'COMP') {
      for (var j = 1; j <= item.numLayers; j++) {
        var l = item.layers[j];
        p('    L' + j + ': ' + l.name + ' (' + (l instanceof TextLayer ? 'text' : l instanceof ShapeLayer ? 'shape' : 'av') + ')');
      }
    }
  }
}
var f = new File('~/ae-bridge-project-probe.txt');
f.open('w');
f.write(out.join('\n'));
f.close();
