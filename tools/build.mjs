// npm run build: zählt die Version hoch und packt alles in eine Datei.
// Eine Datei statt vieler, damit ein Gerät nie alte und neue Teile mischen kann.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const version = String(+JSON.parse(readFileSync('version.json')).version + (process.argv.includes('--same') ? 0 : 1));
writeFileSync('version.json', JSON.stringify({ version }) + '\n');
writeFileSync('js/version.js', `export const VERSION = '${version}';\n`);
await build({ entryPoints: ['js/main.js'], outfile: 'app.js', bundle: true, minify: true, format: 'esm', target: 'safari15.4', legalComments: 'inline' });
for (const f of ['app.html', 'sw.js']) {
  writeFileSync(f, readFileSync(f, 'utf8').replace(/\?v=\d+/g, '?v=' + version).replace(/VERSION = '\d+'/, `VERSION = '${version}'`));
}
console.log('Version', version);
