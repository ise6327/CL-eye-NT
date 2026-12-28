// Builds docs/ (the app GitHub Pages serves) and preview/index.html (sample data only).
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { themeCss } from './src/themes.js';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

rmSync('docs', { recursive: true, force: true });
mkdirSync('docs'); mkdirSync('preview', { recursive: true });
cpSync('static', 'docs', { recursive: true });
cpSync('src/index.html', 'docs/index.html');
const font = (n) => `node_modules/@fontsource-variable/red-hat-${n}/files/red-hat-${n}-latin-wght-normal.woff2`;
for (const n of ['display', 'text']) cpSync(font(n), `docs/${n}.woff2`);
writeFileSync('docs/.nojekyll', '');
const styles = readFileSync('static/app.css', 'utf8') + themeCss();
writeFileSync('docs/app.css', styles);
const bundle = (demo, extra) => build({ entryPoints: ['src/app.js'], bundle: true, format: 'esm', target: 'es2022', define: { __DEMO__: String(demo) }, legalComments: 'inline', ...extra });
await bundle(false, { outfile: 'docs/app.js' });

const files = readdirSync('docs').filter((f) => f[0] !== '.');
const hash = createHash('sha256');
for (const f of files) hash.update(readFileSync('docs/' + f));
writeFileSync('docs/sw.js', readFileSync('src/sw.js', 'utf8').replace('__HASH__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(['./', ...files])));

const js = (await bundle(true, { write: false, minifySyntax: true })).outputFiles[0].text.replaceAll('</script', '<\\/script');
const b64 = (f) => readFileSync('docs/' + f).toString('base64');
const css = styles.replace(/url\((\w+)\.woff2\)/g, (_, n) => `url(data:font/woff2;base64,${b64(n + '.woff2')})`).replace('url(icon.svg)', `url(data:image/svg+xml;base64,${b64('icon.svg')})`);
writeFileSync('preview/index.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Client birthdays preview</title>
<meta name="claude:search" content="A preview of a client birthday dashboard filled with made-up sample clients. It shows birthdays by month, upcoming birthdays, client details, and age and group charts on a deep berry header. A birthday tracker for a client list.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>${css}</style></head><body class="open"><div id="app"></div>
<script type="module">${js}</script></body></html>`);
