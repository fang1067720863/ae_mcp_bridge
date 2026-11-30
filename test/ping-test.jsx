/* Run this in AE via: File > Scripts > Run Script File...
 * Writes result to ~/ae-bridge-ping.txt */
var out = [];
out.push('typeof aeBridgeCall = ' + (typeof aeBridgeCall));
out.push('app.version = ' + app.version);
out.push('project = ' + (app.project ? 'open' : 'none'));
if (typeof aeBridgeCall === 'function') {
  try {
    out.push('ping result = ' + aeBridgeCall('{"tool":"ping","input":{}}'));
  } catch (e) {
    out.push('ping error = ' + e.toString());
  }
}
var f = new File('~/ae-bridge-ping.txt');
f.open('w');
f.write(out.join('\n'));
f.close();
