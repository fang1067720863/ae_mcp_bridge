/* Verify Node-side base64 generation from a PNG file path. */
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';

const path = 'e:/ae_bridge/test/_b64_probe.png';
// 1x1 transparent PNG
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');
writeFileSync(path, png);

const data = { path, tempFile: true, mimeType: 'image/png' };
const base64 = readFileSync(data.path).toString('base64');
console.log('exists:', existsSync(path));
console.log('png bytes:', png.length);
console.log('base64 chars:', base64.length);
console.log('roundtrip match:', Buffer.from(base64, 'base64').equals(png));
if (data.tempFile) unlinkSync(data.path);
console.log('cleaned up:', !existsSync(path));
