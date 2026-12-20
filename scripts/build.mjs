import { build } from 'esbuild';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { BUILTIN_RULES } from '../public/rules.js';
import { compiledRulesSource } from './compile.mjs';
import { donateParts } from './donate.mjs';
import { renderSite, ORIGIN } from './pages.mjs';

// Tests use a fresh output directory so they never overwrite a local build.
const out = process.argv[2] || 'dist';
const origin = new URL(process.env.SITE_ORIGIN || 'http://127.0.0.1:8787');
if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password ||
    origin.pathname !== '/' || origin.search || origin.hash) {
  throw new Error('Set SITE_ORIGIN to an HTTP(S) origin without a path, query or credentials.');
}
const read = (file) => readFile(`public/${file}`, 'utf8');
async function save(file, value) {
  const path = join(out, file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, value);
}
const localize = (s) => s.replaceAll(ORIGIN, origin.origin);
const { pill, sheet, coins } = await donateParts();
const html = (s) => localize(s).replace('<!--DONATE_PILL-->', () => pill)
  .replace('<!--DONATE_SHEET-->', () => sheet);

// Include only distributable assets, never the whole working directory.
await mkdir(out, { recursive: true });
for (const file of ['_headers', 'theme.js', 'guide.js', 'icon.svg', 'icon-192.png',
  'icon-512.png', 'icon-maskable-512.png', 'manifest.webmanifest', 'og.png']) {
  await copyFile(`public/${file}`, join(out, file));
}
for (const file of ['LICENSE', 'NOTICE']) await copyFile(file, join(out, file + '.txt'));
const license = (await read('rules.js')).match(/\/\*![\s\S]*?\*\//)?.[0];
if (!license) throw new Error('Missing attribution for bundled rules');
let compiled = false;
const bundle = await build({
  entryPoints: ['public/app.js'], bundle: true, format: 'iife', target: 'es2020',
  legalComments: 'inline', write: false, banner: { js: license },
  plugins: [{
    name: 'builtin-rules',
    setup(bld) {
      bld.onLoad({ filter: /[\\/]public[\\/]rules\.js$/ }, () => {
        compiled = true;
        return { contents: compiledRulesSource(BUILTIN_RULES), loader: 'js' };
      });
    },
  }],
});
if (!compiled) throw new Error('Expected the built-in rules to be compiled');
await save('app.js', bundle.outputFiles[0].text);
const shell = ['/', '/app.js', '/theme.js', '/manifest.webmanifest', '/icon.svg', '/icon-192.png'];
await save('sw.js', (await read('sw.js')).replace(/const SHELL = \[[^\]]*\];/, `const SHELL = ${JSON.stringify(shell)};`));
const home = await read('index.html');
await save('index.html', html(home));
await save('robots.txt', localize(await read('robots.txt')));
const donateCss = home.match(/\/\* ---- donate ---- \*\/[\s\S]*?\/\* ---- end donate ---- \*\//)?.[0];
await save('guide.css', (await read('guide.css')) + (coins.length && donateCss ? '\n' + donateCss : ''));
const site = renderSite();
for (const [file, content] of Object.entries(site)) {
  await save(file, file.endsWith('.html') ? html(content) : localize(content));
}
console.log(`Built ${BUILTIN_RULES.length} rules and ${Object.keys(site).length} guide and sitemap files.`);
