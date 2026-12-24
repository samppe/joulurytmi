// Paketoi koko pelin yhteen HTML-tiedostoon, joka toimii ilman verkkoa.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const out = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, write: false,
  format: 'iife', target: 'es2020', charset: 'utf8',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = (await readFile('src/index.html', 'utf8')).replace('/*BUNDLE*/', () => js);
await mkdir('docs', { recursive: true });
await writeFile('docs/index.html', html);
console.log(`docs/index.html ${(html.length / 1024).toFixed(0)} kB`);
