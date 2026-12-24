// Bundles the code and the images into one HTML file that works without a network connection.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const { version } = JSON.parse(await readFile('package.json', 'utf8'));

const bundle = await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  charset: 'utf8',
  define: { GAME_VERSION: JSON.stringify(version) },
  loader: { '.png': 'dataurl' },
});

// A literal "</script" inside the code would end the inline script tag too early.
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const template = await readFile('src/index.html', 'utf8');
const html = template.replace('/*BUNDLE*/', () => script);

await mkdir('docs', { recursive: true });
await writeFile('docs/index.html', html);
console.log(`docs/index.html ${(html.length / 1024).toFixed(0)} kB`);
