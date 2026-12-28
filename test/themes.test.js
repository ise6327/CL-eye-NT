import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, colors } from '../src/themes.js';
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// WCAG AA: 4.5 for text, 3 for bars and controls.
const PAIRS = [['ink', 'bg', 4.5], ['ink', 'soft', 4.5], ['ink', 'today', 4.5], ['dim', 'bg', 4.5], ['dim', 'soft', 4.5], ['dim', 'today', 4.5], ['act', 'bg', 4.5], ['act', 'today', 4.5], ['act-on', 'act', 4.5],
  ['on', 'field', 4.5], ['on-dim', 'field', 4.5], ['candle-ink', 'candle', 4.5], ['bad', 'bg', 4.5], ['bar', 'bg', 3], ['col', 'field', 3], ['candle', 'field', 3]];
test('there are 10 themes with different names', () => assert.equal(new Set(THEMES.map((t) => t.id)).size, 10));
for (const t of THEMES) for (const dark of [false, true]) test(`${t.name} ${dark ? 'dark' : 'light'} is readable`, () => {
  const c = colors(t, dark);
  for (const [a, b, min] of PAIRS) assert.ok(ratio(c[a], c[b]) >= min, `${a} ${c[a]} on ${b} ${c[b]}: ${ratio(c[a], c[b]).toFixed(2)} < ${min}`);
});
