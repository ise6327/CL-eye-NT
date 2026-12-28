// The color themes. Each is one main hue in steps of lightness, plus one accent for "today" and the chosen month.
// Working in OKLCH keeps the steps equally light in every hue, so all themes are equally readable.
const T = (id, name, h, c, field, accent) => ({ id, name, h, c, field, accent });
export const THEMES = [
  T('berry', 'Berry', 355, 0.142, 0.4, [0.86, 0.165, 86]),
  T('ocean', 'Ocean', 250, 0.115, 0.42, [0.86, 0.165, 86]),
  T('indigo', 'Indigo', 277, 0.145, 0.36, [0.84, 0.13, 65]),
  T('violet', 'Violet', 303, 0.155, 0.4, [0.87, 0.16, 95]),
  T('teal', 'Teal', 200, 0.07, 0.41, [0.85, 0.13, 75]),
  T('forest', 'Forest', 152, 0.085, 0.4, [0.88, 0.165, 98]),
  T('olive', 'Olive', 118, 0.075, 0.41, [0.84, 0.13, 65]),
  T('terracotta', 'Terracotta', 42, 0.12, 0.43, [0.88, 0.14, 92]),
  T('crimson', 'Crimson', 22, 0.15, 0.4, [0.87, 0.15, 86]),
  T('graphite', 'Graphite', 255, 0.014, 0.34, [0.84, 0.12, 225]),
];

function hex([L, C, H]) {
  const convert = (c) => {
    const a = c * Math.cos(H * Math.PI / 180), b = c * Math.sin(H * Math.PI / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  };
  let rgb = convert(C);
  while (C > 0 && rgb.some((v) => v < -0.0005 || v > 1.0005)) rgb = convert(C = Math.max(0, C - 0.002)); // stay within what screens show
  return '#' + rgb.map((v) => { v = Math.min(1, Math.max(0, v)); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0'); }).join('');
}

export function colors({ h, c, field, accent }, dark) {
  const k = Math.min(1, c / 0.1), at = (L, C) => hex([L, C * k, h]), main = (L, share = 1) => hex([L, c * share, h]);
  const shared = { on: '#ffffff', 'on-dim': at(0.89, 0.045), col: at(0.74, 0.11), candle: hex(accent), 'candle-ink': at(0.22, 0.04) };
  return dark
    ? { ...shared, bg: at(0.18, 0.02), soft: at(0.25, 0.03), ink: at(0.95, 0.015), dim: at(0.77, 0.035), line: at(0.35, 0.03), field: main(field - 0.07, 0.85), bar: main(0.68), act: at(0.79, 0.11), 'act-on': at(0.2, 0.04), bad: '#ff9a92', today: hex([0.36, 0.055, accent[2]]) }
    : { ...shared, bg: '#ffffff', soft: at(0.965, 0.012), ink: at(0.23, 0.045), dim: at(0.48, 0.04), line: at(0.9, 0.018), field: main(field), bar: main(0.54), act: main(field), 'act-on': '#ffffff', bad: '#b3261e', today: hex([0.955, 0.055, accent[2]]) };
}

export function themeCss() {
  const vars = (t, dark) => Object.entries(colors(t, dark)).map(([k, v]) => `--${k}:${v}`).join(';');
  const light = THEMES.map((t, i) => `${i ? '' : ':root,'}[data-color=${t.id}]{${vars(t)}}`).join('\n');
  const dark = (root) => THEMES.map((t, i) => `${i ? '' : root + ','}${root}[data-color=${t.id}],${root} [data-color=${t.id}]{${vars(t, true)}}`).join('\n');
  return `${light}\n@media(prefers-color-scheme:dark){\n${dark(':root:not([data-theme=light])')}\n}\n${dark(':root[data-theme=dark]')}\n`;
}
