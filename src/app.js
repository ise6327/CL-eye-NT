import { parseId, formatId, birthdayIn } from './mykad.js';
import { buildClients, valuesOf } from './clients.js';
import { readSheets, analyse, FileProblem } from './sheet.js';
import * as vault from './vault.js';
import { givenName } from './names.js';
import { toIcs } from './calendar.js';
import { THEMES } from './themes.js';
import { STATUS, MESSAGE, newReview, guessColumns, buildPolicies, markedOn, mergeMarks, fillMessage } from './policy.js';
import { sampleData } from './sample.js';

const DEMO = __DEMO__; // true only in the sample-data preview build
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const app = document.getElementById('app');
const S = { data: null, lock: null, sample: false, view: 'dashboard', month: new Date().getMonth(), filter: 'all', q: '', sort: 'name', by: 'Gender', limit: 100, reminder: 'day' };
S.autoLock = null; // minutes, 0 for never; kept per device, not in the shared copy
let policies = [], clients = [], today = new Date();

// ---------- small helpers ----------
// Every value goes in as text, never as markup, so nothing in the Excel file can run as code.
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (['value', 'checked', 'selected', 'className'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(3).filter((x) => x !== null && x !== undefined && x !== false).map((x) => (x instanceof Node ? x : String(x))));
  return el;
}
const show = (...nodes) => app.replaceChildren(...nodes.flat().filter(Boolean));
const plural = (n, one, many = one + 's') => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
const dateText = (d, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => d.toLocaleDateString('en-GB', opts);
const when = (n) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`);
const field = (label, input, hint) => h('label', { className: 'field' }, h('span', {}, label), input, hint && h('small', {}, hint));
const select = (id, options, value, onchange) => h('select', { id, onchange: (e) => onchange(e.target.value) },
  options.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) }, t)));

function dialog(title, body, id = 'dialog') {
  const d = h('dialog', { id, 'aria-label': title, onclick: (e) => e.target === d && d.close(), onclose: () => d.remove() },
    h('div', { className: 'sheet' }, h('header', {}, h('h2', {}, title), h('button', { className: 'quiet', onclick: () => d.close() }, 'Close')), body));
  document.body.append(d);
  d.showModal();
  return d;
}
function toast(text) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { className: 'toast', role: 'status' }, text);
  document.body.append(t);
  setTimeout(() => t.remove(), 5000);
}

// ---------- color theme ----------
const root = document.documentElement;
const paintFrame = () => document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--field').trim());
function setTheme(id) {
  root.dataset.color = id;
  try { localStorage.setItem('color', id); } catch { /* the choice lasts until the app closes */ }
  paintFrame();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintFrame);
function themePicker() {
  const pick = (i) => { setTheme(THEMES[i].id); buttons.forEach((b, n) => { b.setAttribute('aria-checked', n === i); b.tabIndex = n === i ? 0 : -1; }); };
  const current = Math.max(0, THEMES.findIndex((t) => t.id === root.dataset.color));
  const buttons = THEMES.map((t, i) => h('button', { role: 'radio', 'data-color': t.id, 'aria-checked': String(i === current), tabindex: i === current ? '0' : '-1', onclick: () => pick(i), onkeydown: (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (i + step + THEMES.length) % THEMES.length;
    pick(next); buttons[next].focus();
  } }, h('span', { className: 'look', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), t.name));
  return h('section', { className: 'block' }, h('h2', {}, 'Color theme'), h('div', { className: 'themes', role: 'radiogroup', 'aria-label': 'Color theme' }, buttons),
    h('p', { className: 'note' }, 'Light or dark follows your device. Each device keeps its own theme.'));
}

// ---------- locking ----------
let idle, hiddenAt = 0, picking = false;
async function lockNow() {
  if (!S.data || S.sample) return;
  S.data = S.lock = null; clients = []; policies = [];
  app.replaceChildren();
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  try { await vault.storeDevice({ autoLock: S.autoLock, lock: null }); } catch { /* storage is gone, so nothing is kept */ }
  location.reload(); // clears decrypted data from memory
}
const locks = () => S.data && !S.sample && S.autoLock !== 0;
function touch() { clearTimeout(idle); if (locks()) idle = setTimeout(lockNow, S.autoLock * 60e3); }
// With "Never", the key stays in this browser's storage so the app opens without the passphrase.
const rememberDevice = () => vault.storeDevice({ autoLock: S.autoLock, lock: S.autoLock === 0 ? S.lock : null });
for (const e of ['pointerdown', 'keydown', 'scroll']) addEventListener(e, touch, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  const grace = picking ? 10 * 60e3 : 60e3; // choosing a file also hides the app
  if (document.hidden) {
    hiddenAt = Date.now();
    document.body.classList.add('veil'); // keeps names out of the app switcher picture
    if (locks()) { clearTimeout(idle); idle = setTimeout(lockNow, grace); }
  } else {
    if (locks() && hiddenAt && Date.now() - hiddenAt > grace) return lockNow();
    document.body.classList.remove('veil');
    const now = new Date();
    if (S.data && now.toDateString() !== today.toDateString()) { compute(); main(); }
    touch();
  }
});

// ---------- files ----------
// Without a list of types, Chrome on Android also offers the camera and sound recorder and asks for
// their permissions. The generic last type keeps every file from Google Drive selectable.
const FILE_TYPES = '.xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain,application/octet-stream';
function fileButton(label, onfile, className = 'primary') {
  const input = h('input', { type: 'file', accept: FILE_TYPES, hidden: true, onchange: async () => {
    picking = false;
    const f = input.files[0];
    input.value = '';
    if (f) onfile(f);
  }, oncancel: () => { picking = false; } });
  return h('span', {}, h('button', { className, type: 'button', onclick: () => { picking = true; input.click(); } }, label), input);
}
const errorBox = () => h('p', { className: 'error', role: 'alert' });

async function openFile(file, err) {
  err.textContent = '';
  try {
    if (file.size > 40e6) throw new FileProblem('This file is larger than 40 MB.');
    const buffer = await file.arrayBuffer();
    const record = new Uint8Array(buffer)[0] === 0x7b && vault.readRecord(new TextDecoder().decode(buffer));
    if (record) return unlockScreen(record, true);
    setupColumns(await readSheets(buffer, file.name), file.name);
  } catch (e) {
    err.textContent = e instanceof FileProblem ? e.message : 'This file could not be opened. Please try again.';
  }
}

// ---------- screens before the app opens ----------
const gate = (title, ...body) => { document.body.className = 'gate'; show(h('main', { className: 'card' }, h('div', { className: 'mark', 'aria-hidden': 'true' }), h('h1', {}, title), ...body)); };

function welcome() {
  const err = errorBox();
  gate('Client birthdays',
    h('p', {}, 'Open your Excel client list, or the encrypted copy from your Google Drive. The file is read on this device and is never uploaded by this app.'),
    h('div', { className: 'actions' }, fileButton('Open a file', (f) => openFile(f, err)),
      h('button', { className: 'quiet', onclick: startSample }, 'Try it with sample clients')), err);
}
function startSample() { S.sample = true; S.data = sampleData(); start(); }

function setupColumns(sheets, source) {
  let sheet = 0, a = analyse(sheets[0]);
  const previous = !S.sample && S.data;
  const reuse = () => { // keep the choices made last time for columns with the same heading
    if (!previous) return;
    a.columns.forEach((c) => { const old = previous.columns.find((o) => o.name === c.name); if (old) c.mode = old.mode; });
    (previous.leftOut || []).forEach((n) => { const c = a.columns.find((x) => x.name === n); if (c) c.mode = 'drop'; });
  };
  reuse();
  const draw = () => {
    const opts = [[-1, 'Not in this file'], ...a.columns.map((c, i) => [i, c.name])];
    const good = a.rows.filter((r) => parseId(r[a.map.id]).ok).length;
    const pick = (key, label) => field(label, select('map-' + key, opts, a.map[key], (v) => { a.map[key] = +v; if (key === 'id' && +v >= 0) a.columns[v].mode = 'mask'; draw(); }));
    const err = errorBox();
    gate('Check your columns',
      sheets.length > 1 && field('Excel sheet', select('sheet', sheets.map((s, i) => [i, s.name]), sheet, (v) => { sheet = +v; a = analyse(sheets[v]); reuse(); draw(); })),
      h('p', {}, `${plural(a.rows.length, 'client row')} found. ${a.map.id < 0 ? 'No ID column was recognised, so please choose it.' : `${plural(good, 'birthday')} can be read from the ID numbers.`}`),
      h('div', { className: 'fields' }, pick('id', 'ID number'), pick('name', 'Client name'), pick('phone', 'Phone')),
      h('h2', {}, 'How to treat each column'),
      h('p', { className: 'note' }, 'Hidden columns stay covered until you tap Show. Columns left out are never stored in the app.'),
      h('div', { className: 'columns' }, a.columns.map((c, i) => h('label', {}, h('span', {}, c.name),
        i === a.map.id || i === a.map.name ? h('em', {}, i === a.map.id ? 'Hidden' : 'Shown')
          : select('mode-' + i, [['show', 'Shown'], ['mask', 'Hidden until tapped'], ['drop', 'Leave out']], c.mode, (v) => { c.mode = v; })))),
      h('div', { className: 'actions' }, h('button', { className: 'primary', onclick: next }, 'Continue'),
        h('button', { className: 'quiet', onclick: () => (previous ? main() : boot()) }, 'Cancel')), err);
    async function next() {
      if (a.map.id < 0 || a.map.name < 0) { err.textContent = 'Choose the ID number column and the client name column first.'; return; }
      if (a.map.phone === a.map.id || a.map.phone === a.map.name) a.map.phone = -1;
      a.columns[a.map.id].mode = 'mask'; a.columns[a.map.name].mode = 'show';
      const keep = a.columns.map((_, i) => i).filter((i) => a.columns[i].mode !== 'drop');
      const data = {
        source, listAt: Date.now(), calendar: previous?.calendar || {}, review: previous?.review, leftOut: a.columns.filter((c) => c.mode === 'drop').map((c) => c.name),
        columns: keep.map((i) => a.columns[i]), rows: a.rows.map((r) => keep.map((i) => r[i])),
        map: Object.fromEntries(Object.entries(a.map).map(([k, i]) => [k, keep.indexOf(i)])),
      };
      if (!previous) return createPassphrase(data);
      S.data = data; await persist(); start(); toast('Client list replaced. Save a new encrypted copy to your Google Drive for your other device.');
    }
  };
  draw();
}

function passphraseProblem(p, again) {
  if (p.length < 7) return 'Use at least 7 characters.';
  if (/^\d+$/.test(p) || new Set(p.toLowerCase()).size < 4) return 'That is too easy to guess. Mix letters with numbers or symbols.';
  if (p !== again) return 'The two entries do not match.';
}
const secretInput = (id, kind) => h('input', { id, type: 'password', autocomplete: kind, required: true, autocapitalize: 'none', spellcheck: 'false' });
// Password managers need a user name to save the passphrase behind Face ID or fingerprint.
const userField = () => h('input', { type: 'text', name: 'username', autocomplete: 'username', value: 'Client birthdays', readonly: true, className: 'offscreen', tabindex: '-1', 'aria-hidden': 'true' });

function newPassphraseForm(label, onsubmit) {
  const p = secretInput('new-pass', 'new-password'), again = secretInput('new-pass-2', 'new-password'), err = errorBox();
  const go = h('button', { className: 'primary' }, label);
  return h('form', { onsubmit: async (e) => {
    e.preventDefault();
    err.textContent = passphraseProblem(p.value, again.value) || '';
    if (err.textContent) return;
    go.disabled = true; go.textContent = 'Encrypting…';
    await new Promise((r) => setTimeout(r, 30));
    try { await onsubmit(p.value, err); } catch { err.textContent = 'The data could not be saved on this device. Check that private browsing is off.'; }
    go.disabled = false; go.textContent = label;
  } }, userField(), field('New passphrase', p, 'At least 7 characters, not only numbers. Longer is safer.'), field('Type it again', again), err, h('div', { className: 'actions' }, go));
}
function createPassphrase(data) {
  gate('Choose a passphrase',
    h('p', {}, 'It encrypts your client list, and you need the same one on every device. Nobody can recover it for you, so keep it somewhere safe and keep your original Excel file.'),
    newPassphraseForm('Encrypt and open', async (pass) => {
      const lock = await vault.newLock(pass);
      await vault.storeRecord(await vault.seal(data, lock));
      S.data = data; S.lock = lock; S.sample = false;
      navigator.storage?.persist?.();
      start();
    }));
}

function unlockScreen(record, incoming) {
  const p = secretInput('pass', 'current-password'), err = errorBox(), go = h('button', { className: 'primary' }, 'Unlock');
  const other = errorBox();
  const form = h('form', { onsubmit: async (e) => {
    e.preventDefault();
    go.disabled = true; go.textContent = 'Unlocking…'; err.textContent = '';
    await new Promise((r) => setTimeout(r, 30));
    try {
      const { data, lock } = await vault.open(record, p.value);
      if (incoming) {
        const current = await vault.loadRecord();
        // Read this device's own list too, if the same passphrase opens it, to keep what was marked here.
        const mine = current && await vault.open(current, p.value).then((x) => x.data, () => null);
        const older = mine ? (mine.listAt || 0) > (data.listAt || 0) : current && current.savedAt > record.savedAt;
        if (older && !form.dataset.sure) {
          form.dataset.sure = '1';
          err.textContent = `The client list in this copy is older than the one already on this device (copy saved ${dateText(new Date(record.savedAt))}). Tap Unlock again to use it anyway.`;
          go.disabled = false; go.textContent = 'Unlock';
          return;
        }
        await vault.storeRecord(record);
        navigator.storage?.persist?.();
        if (mine) {
          data.calendar = { ...mine.calendar, ...data.calendar };
          const latest = (current.savedAt > record.savedAt && mine.review) || data.review || mine.review;
          if (latest) data.review = { ...latest, marks: mergeMarks(mine.review?.marks, data.review?.marks) };
        }
        S.data = data; S.lock = lock; S.sample = false;
        if (mine) await persist(); else S.savedAt = record.savedAt;
      } else { S.data = data; S.lock = lock; S.savedAt = record.savedAt; S.sample = false; }
      start();
    } catch {
      err.textContent = 'That passphrase did not unlock the list.';
      go.disabled = false; go.textContent = 'Unlock'; p.select();
    }
  } }, userField(), field('Passphrase', p), err, h('div', { className: 'actions' }, go));
  gate(incoming ? 'Open encrypted copy' : 'Client birthdays',
    h('p', {}, `Encrypted list saved ${dateText(new Date(record.savedAt))}.`), form,
    h('details', {}, h('summary', {}, 'Other options'),
      h('div', { className: 'actions' }, fileButton('Open a newer copy', (f) => openFile(f, other), 'quiet'),
        h('button', { className: 'quiet', onclick: eraseDialog }, 'Forgotten passphrase')), other));
  p.focus();
}
function eraseDialog() {
  dialog('Erase this device\'s copy?', h('div', {},
    h('p', {}, 'A forgotten passphrase cannot be recovered. You can erase the encrypted list from this device and start again from your Excel file. Your Excel file and your Google Drive are not touched.'),
    h('div', { className: 'actions' }, h('button', { className: 'danger', onclick: async () => { await vault.eraseRecord(); S.data = null; location.reload(); } }, 'Erase from this device'))));
}

// ---------- data ----------
async function persist() {
  if (S.sample) return;
  const r = await vault.seal(S.data, S.lock);
  await vault.storeRecord(r);
  S.savedAt = r.savedAt;
}
function compute() {
  today = new Date();
  clients = buildClients(S.data, today);
  const { columns, rows } = S.data, review = S.data.review ||= newReview(columns, rows);
  if (!review.v) { if (review.years === 5) review.years = 1; review.v = 2; } // the first version started at 5 years
  if (!columns.some((c) => c.name === review.start)) Object.assign(review, guessColumns(columns, rows)); // a new Excel file can have other headings
  policies = buildPolicies(clients, columns, review, today);
}
function start() {
  if (!S.sample) { S.autoLock ??= S.data.autoLock || 3; rememberDevice().catch(() => {}); }
  compute(); S.month = today.getMonth(); S.view = 'dashboard'; S.filter = 'all'; S.q = ''; touch(); main();
}

// ---------- the app ----------
function main() {
  document.body.className = 'open';
  const tab = (id, label) => h('button', { 'aria-current': S.view === id ? 'page' : null, onclick: () => { S.view = id; main(); scrollTo(0, 0); } }, label);
  show(
    h('header', { className: 'bar' }, h('div', { className: 'wrap' }, h('strong', {}, 'Client birthdays'),
      h('nav', { 'aria-label': 'Main' }, tab('dashboard', 'Dashboard'), tab('clients', 'Clients'), tab('reviews', 'Reviews'), tab('settings', 'Settings')),
      !S.sample && h('button', { className: 'lock', onclick: lockNow }, 'Lock'))),
    { dashboard, clients: clientList, reviews, settings, calendar: calendarScreen }[S.view]());
}

const monthOf = (m) => {
  // Months already gone this year are shown for next year.
  const year = today.getFullYear() + (m < today.getMonth() ? 1 : 0);
  return { year, list: clients.filter((c) => c.p.ok && c.p.month === m + 1).sort((a, b) => a.p.day - b.p.day || a.name.localeCompare(b.name)) };
};

function dashboard() {
  const m = S.month, { year, list } = monthOf(m), counts = MONTHS.map((_, i) => monthOf(i).list.length), max = Math.max(1, ...counts);
  const thisMonth = m === today.getMonth(), t0 = today.getDate();
  const todays = thisMonth ? list.filter((c) => c.next.days === 0) : [];
  const soon = clients.filter((c) => c.next && c.next.days <= 7).length, check = clients.filter((c) => c.problem).length;
  const go = (filter) => () => { S.view = 'clients'; S.filter = filter; S.q = ''; main(); scrollTo(0, 0); };
  const setMonth = (i) => { S.month = i; main(); document.getElementById('month-' + i)?.focus({ preventScroll: true }); };

  const row = (c) => {
    const date = birthdayIn(c.p, year), past = thisMonth && date.getDate() < t0;
    return h('li', { className: (past ? 'past ' : '') + (thisMonth && c.next.days === 0 ? 'today' : '') }, h('button', { onclick: () => details(c) },
      h('b', { className: 'day' }, c.p.day), h('span', { className: 'who' }, h('strong', {}, c.name), h('span', {}, `${dateText(date, { weekday: 'long' })}, ${past ? 'turned' : 'turns'} ${year - c.p.year}`)),
      thisMonth && h('span', { className: 'when' }, past ? 'Passed' : when(c.next.days))));
  };
  const tile = (n, label, onclick) => h(onclick ? 'button' : 'div', { className: 'tile', onclick }, h('b', {}, n.toLocaleString('en')), h('span', {}, label));

  return h('main', {},
    S.sample && h('p', { className: 'sample' }, h('span', { className: 'wrap' }, 'These are made-up sample clients.', !DEMO && h('button', { onclick: () => { S.sample = false; S.data = null; boot(); } }, 'Leave the sample'))),
    h('section', { className: 'hero' }, h('div', { className: 'wrap' },
      h('div', { className: 'headline' }, h('h1', {}, `${plural(list.length, 'birthday')} in ${MONTHS[m]}`),
        h('p', {}, todays.length ? `Today: ${todays.map((c) => c.name).join(', ')}` : thisMonth ? 'No birthdays today' : String(year))),
      h('div', { className: 'months', role: 'group', 'aria-label': 'Birthdays in each month' }, MONTHS.map((name, i) => h('button', {
        id: 'month-' + i, 'aria-pressed': i === m ? 'true' : 'false', 'aria-label': `${name}, ${plural(counts[i], 'birthday')}`, onclick: () => setMonth(i),
      }, h('span', { className: 'col' }, h('b', {}, counts[i]), h('i', { style: { height: `${(counts[i] / max) * 100}%` } })), h('span', { className: 'm' }, name.slice(0, 3))))))),
    h('div', { className: 'wrap split' },
      h('section', { className: 'list' }, h('h2', {}, `${MONTHS[m]} ${year}`),
        list.length ? h('ol', { className: 'birthdays' }, list.map(row)) : h('p', { className: 'note' }, 'No client has a birthday in this month.'),
        !thisMonth && h('button', { className: 'quiet', onclick: () => setMonth(today.getMonth()) }, `Back to ${MONTHS[today.getMonth()]}`)),
      h('div', { className: 'stats' },
        h('div', { className: 'tiles' }, tile(clients.length, 'Clients', go('all')), tile(soon, 'Birthdays in the next 7 days', go('week')), tile(check, 'IDs to check', go('check')),
          S.data.review.start && tile(policies.filter((x) => x.state === 'due').length, 'Policies to review', () => { S.view = 'reviews'; S.due = 'due'; main(); scrollTo(0, 0); })),
        ageChart(), breakdown())));
}

function bars(rows) {
  const max = Math.max(1, ...rows.map((r) => r[1])), total = rows.reduce((n, r) => n + r[1], 0) || 1;
  return h('dl', { className: 'bars' }, rows.map(([label, n]) => h('div', { title: `${label}: ${n} (${Math.round((n / total) * 100)}%)` },
    h('dt', {}, label), h('dd', {}, h('i', { style: { width: `${(n / max) * 100}%` } }), h('b', {}, n.toLocaleString('en'))))));
}
function ageChart() {
  const bins = [['Under 18', 0, 17], ['18 to 29', 18, 29], ['30 to 39', 30, 39], ['40 to 49', 40, 49], ['50 to 59', 50, 59], ['60 to 69', 60, 69], ['70 and over', 70, 200]];
  const aged = clients.filter((c) => c.p.ok);
  return h('section', {}, h('h2', {}, 'Age'), aged.length > 0 && h('p', { className: 'note' }, `Average age ${Math.round(aged.reduce((n, c) => n + c.age, 0) / aged.length)}`),
    bars(bins.map(([l, a, b]) => [l, aged.filter((c) => c.age >= a && c.age <= b).length])));
}
function breakdown() {
  const { columns, rows, map } = S.data, groups = { Gender: (c) => c.p.gender || 'Unknown', Birthplace: (c) => c.p.birthplace || 'Unknown' };
  columns.forEach((col, i) => {
    if (col.mode !== 'show' || i === map.id || i === map.name) return;
    const distinct = new Set(rows.map((r) => r[i].toLowerCase())).size;
    if (distinct > 1 && distinct <= 25 && distinct <= rows.length / 2) groups[`${col.name} `] = (c) => valuesOf(c, i).map((v) => v || 'Blank');
  });
  if (!groups[S.by]) S.by = 'Gender';
  const tally = new Map();
  clients.forEach((c) => { for (const v of [groups[S.by](c)].flat()) { const k = v.toLowerCase(), e = tally.get(k) || [v, 0]; e[1]++; tally.set(k, e); } });
  const several = clients.some((c) => Array.isArray(groups[S.by](c)) && groups[S.by](c).length > 1);
  let out = [...tally.values()].sort((a, b) => b[1] - a[1]);
  if (out.length > 9) out = [...out.slice(0, 8), ['All others', out.slice(8).reduce((n, r) => n + r[1], 0)]];
  return h('section', {}, h('h2', {}, 'Clients by group'),
    field('Group by', select('group-by', Object.keys(groups).map((g) => [g, g.trim()]), S.by, (v) => { S.by = v; main(); document.getElementById('group-by').focus({ preventScroll: true }); })), bars(out),
    several && h('p', { className: 'note' }, 'A client with more than one of these is counted in each.'));
}

function clientList() {
  const results = h('div');
  const draw = () => {
    const q = S.q.trim().toLowerCase(), digits = q.replace(/\D/g, '');
    const visible = S.data.columns.map((c, i) => (c.mode === 'show' ? i : -1)).filter((i) => i >= 0);
    let list = clients.filter((c) => (S.filter === 'all' || (S.filter === 'week' ? c.next?.days <= 7 : c.problem))
      && (!q || visible.some((i) => c.rows.some((r) => r[i].toLowerCase().includes(q))) || (digits.length >= 4 && /^[\d\s-]+$/.test(q) && c.p.id?.includes(digits))));
    const byName = (a, b) => a.name.localeCompare(b.name);
    list.sort(S.sort === 'name' ? byName : (a, b) => (a.next?.days ?? 999) - (b.next?.days ?? 999) || byName(a, b));
    results.replaceChildren(h('p', { className: 'note', role: 'status' }, plural(list.length, 'client')),
      h('ul', { className: 'clients' }, list.slice(0, S.limit).map((c) => h('li', {}, h('button', { onclick: () => details(c) },
        h('span', { className: 'who' }, h('strong', {}, c.name), h('span', {}, S.filter === 'check' ? c.problem : c.p.ok ? `${c.p.day} ${MONTHS[c.p.month - 1]}, age ${c.age}${c.rows.length > 1 ? `, ${c.rows.length} records` : ''}` : c.problem)),
        c.next && h('span', { className: 'when' }, when(c.next.days)))))),
      list.length > S.limit && h('button', { className: 'quiet', onclick: () => { S.limit += 200; draw(); } }, 'Show more'));
  };
  S.limit = 100;
  draw();
  return h('main', { className: 'wrap page' }, h('h1', {}, 'Clients'),
    h('div', { className: 'filters' },
      field('Search', h('input', { id: 'search', type: 'search', value: S.q, autocomplete: 'off', oninput: (e) => { S.q = e.target.value; draw(); } })),
      field('Show', select('filter', [['all', 'All clients'], ['week', 'Birthday in the next 7 days'], ['check', 'IDs to check']], S.filter, (v) => { S.filter = v; draw(); })),
      field('Sort by', select('sort', [['name', 'Name'], ['next', 'Next birthday']], S.sort, (v) => { S.sort = v; draw(); }))),
    results);
}

// ---------- policy reviews ----------
const running = (x) => (x.years < 1 ? 'Running for less than a year' : `Running for ${plural(x.years, 'year')}`);
const shortDate = (d) => dateText(d, { day: 'numeric', month: 'short', year: 'numeric' });
const nameFor = (c) => S.data.calendar?.[`${c.p.id} ${c.name}`]?.name ?? givenName(c.name).name;
async function setMark(x, status) {
  const now = new Date();
  S.data.review.marks[x.key] = { status, on: markedOn(now), at: +now };
  compute();
  try { await persist(); } catch { toast('This mark could not be saved on this device.'); }
}
function reviews() {
  const { columns, review } = S.data;
  if (!review.start) return h('main', { className: 'wrap page' }, h('h1', {}, 'Policies to review'),
    h('p', {}, 'No policy start date column was recognised. If your list has one, choose it here.'), reviewColumns(),
    h('p', { className: 'note' }, 'If it is missing from the list, add it to your Excel file or open the file again and do not leave that column out.'));
  const groups = [['due', 'Due now'], ['soon', 'Due in the next 90 days'], ['contacted', 'Contacted'], ['closed', 'Upgraded or not interested'], ['later', 'Not due yet'], ['unknown', 'Start date missing or unclear']];
  const step = (by, sign, label) => {
    const years = review.years + by, id = by > 0 ? 'years-more' : 'years-less';
    return h('button', { id, className: 'quiet', 'aria-label': label, disabled: years < 1 || years > 30, onclick: () => { review.years = years; saveReview(); document.getElementById(id).focus({ preventScroll: true }); } }, sign);
  };
  const count = (id) => policies.filter((x) => x.state === id).length;
  if (!groups.some(([id]) => id === S.due)) S.due = 'due';
  const list = policies.filter((x) => x.state === S.due), max = S.limit;
  const right = (x) => (x.state === 'due' ? (x.days === 0 ? 'Due today' : `Due ${shortDate(x.due)}`) : x.state === 'soon' ? when(x.days) : x.mark ? `${STATUS[x.mark.status]}` : x.due ? shortDate(x.due) : '');
  return h('main', { className: 'wrap page' }, h('h1', {}, 'Policies to review'),
    h('div', { className: 'stepper', role: 'group', 'aria-label': 'Years before a review' }, h('span', {}, 'Running for at least'),
      step(-1, '−', 'One year less'), h('output', { 'aria-live': 'polite' }, plural(review.years, 'year')), step(1, '+', 'One year more')),
    field('Show', select('due', groups.map(([id, label]) => [id, `${label} (${count(id)})`]), S.due, (v) => { S.due = v; S.limit = 100; main(); document.getElementById('due').focus({ preventScroll: true }); })),
    list.length ? h('ul', { className: 'clients' }, list.slice(0, max).map((x) => h('li', {}, h('button', { onclick: () => details(x.client) },
      h('span', { className: 'who' }, h('strong', {}, x.client.name), h('span', {}, [x.plan, x.start ? (x.plan ? running(x).toLowerCase() : running(x)) : x.row[columns.findIndex((c) => c.name === review.start)] || 'No start date'].filter(Boolean).join(', '))),
      h('span', { className: 'when' }, right(x)))))) : h('p', { className: 'note' }, 'No policies here.'),
    list.length > max && h('button', { className: 'quiet', onclick: () => { S.limit += 200; main(); } }, 'Show more'));
}
const saveReview = async () => { compute(); main(); await persist(); };
function reviewColumns() {
  const { columns, map, review } = S.data, names = columns.filter((_, i) => i !== map.id && i !== map.name).map((c) => c.name);
  const pick = (key, label) => field(label, select('review-' + key, [['', 'None'], ...names.map((n) => [n, n])], review[key], (v) => { review[key] = v; saveReview(); }));
  return h('div', { className: 'fields' }, pick('start', 'Policy start date column'), pick('plan', 'Plan type column'));
}
function reviewSettings() {
  const { review } = S.data;
  return h('section', { className: 'block' }, h('h2', {}, 'Policy reviews'),
    field('A policy is due for review after', select('review-years', Array.from({ length: 30 }, (_, i) => [i + 1, plural(i + 1, 'year')]), review.years, (v) => { review.years = +v; saveReview(); })),
    reviewColumns(),
    field('Message to copy', h('textarea', { id: 'review-message', rows: '4', onchange: (e) => { review.message = e.target.value.trim() || MESSAGE; e.target.value = review.message; persist(); } }, review.message), '{name}, {plan} and {years} are filled in for each policy.'));
}

function details(c) {
  const { columns, map } = S.data;
  const said = h('p', { className: 'said', role: 'status' });
  const copyButton = (label, text) => {
    const b = h('button', { className: 'copy', 'aria-label': `Copy ${label}`, title: `Copy ${label}`, onclick: async () => {
      try { await navigator.clipboard.writeText(text); } catch { said.textContent = 'This browser blocked copying. Press and hold the text to copy it.'; return; }
      said.textContent = `${label} copied`;
      b.classList.add('done');
      clearTimeout(b.timer);
      b.timer = setTimeout(() => b.classList.remove('done'), 2000);
      clearTimeout(said.timer);
      said.timer = setTimeout(() => { said.textContent = ''; }, 2000);
    } }, h('i', { 'aria-hidden': 'true' }));
    return b;
  };
  const line = (k, v, copy) => h('div', {}, h('dt', {}, k), h('dd', {}, v), copy && copyButton(k, copy));
  const covered = (value) => {
    const text = h('span', {}, '••••••••'), b = h('button', { className: 'quiet small', onclick: () => {
      const open = b.textContent === 'Hide';
      text.textContent = open ? '••••••••' : value; b.textContent = open ? 'Show' : 'Hide';
    } }, 'Show');
    return h('span', { className: 'covered' }, text, b);
  };
  const phone = (v) => (/^[13-9]\d{7,9}$/.test(v) ? '0' + v : v); // Excel drops the leading zero
  // IDs are copied as 12 digits with no dashes, which is what most forms accept.
  const copyText = (i, row) => (i === map.id && c.p.ok ? c.p.id : i === map.phone ? phone(row[i]) : row[i]);
  const value = (col, i, row) => {
    let v = row[i];
    if (!v) return h('span', { className: 'note' }, 'Blank');
    if (i === map.id && c.p.ok) v = formatId(c.p.id);
    if (i === map.phone) {
      v = phone(v);
      if (col.mode === 'show') return h('a', { href: 'tel:' + v.replace(/[^\d+]/g, '') }, v);
    }
    return col.mode === 'mask' ? covered(v) : v;
  };
  const differs = (i) => i !== map.id && i !== map.name && valuesOf(c, i).length > 1;
  const born = c.p.ok && `${c.p.day} ${MONTHS[c.p.month - 1]} ${c.p.year}`;
  let marked = false;
  const mine = policies.filter((x) => x.client === c && x.start);
  const reviewPart = (x, n) => h('section', { className: 'policy' }, h('h3', {}, x.plan || `Policy ${n + 1}`),
    h('p', {}, `${running(x)}, since ${shortDate(x.start)}. ${x.days <= 0 && !x.mark ? 'Due for review.' : x.state === 'contacted' ? `Contacted on ${shortDate(new Date(x.mark.at))}.` : `Next review ${shortDate(x.due)}.`}`),
    h('div', { className: 'mark-row' }, field('Status', select('mark-' + n, [['none', 'Not contacted'], ...Object.entries(STATUS)], x.mark?.status || 'none', (v) => { marked = true; setMark(x, v); })),
      h('div', { className: 'message' }, h('span', {}, 'Message'), copyButton('Message', fillMessage(S.data.review.message, { name: nameFor(c), plan: x.plan, years: x.years })))));
  const d = dialog(c.name, h('div', {}, said,
    c.p.ok && h('div', { className: 'birthday' }, h('b', {}, born),
      h('span', {}, c.next.days === 0 ? `Turns ${c.next.turns} today` : `Turns ${c.next.turns} on ${dateText(c.next.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} (${when(c.next.days).toLowerCase()})`)),
    c.problem && h('p', { className: 'warn' }, h('strong', {}, 'Check this ID: '), c.problem),
    h('dl', { className: 'facts' }, line(columns[map.name].name, c.name, c.name), born && line('Date of birth (from ID)', born, born),
      columns.map((col, i) => i !== map.name && !differs(i) && line(col.name, value(col, i, c.rows[0]), copyText(i, c.rows[0]))),
      c.p.ok && [line('Gender (from ID)', c.p.gender), line('Birthplace (from ID)', c.p.birthplace)]),
    c.rows.length > 1 && [h('p', { className: 'note' }, `Merged from ${c.rows.length} rows in your Excel file.${columns.some((_, i) => differs(i)) ? ' What differs is listed for each record.' : ' They are identical.'}`),
      columns.some((_, i) => differs(i)) && c.rows.map((r, n) => h('section', {}, h('h3', {}, `Record ${n + 1}`), h('dl', { className: 'facts' }, columns.map((col, i) => differs(i) && line(col.name, value(col, i, r), copyText(i, r))))))],
    mine.length > 0 && h('section', { className: 'policies' }, h('h2', {}, 'Policy review'), mine.map(reviewPart))), 'client');
  d.addEventListener('close', () => { if (marked && S.data) main(); });
}

function settings() {
  const err = errorBox();
  const block = (title, text, ...actions) => h('section', { className: 'block' }, h('h2', {}, title), h('p', {}, text), h('div', { className: 'actions' }, actions));
  if (S.sample) return h('main', { className: 'wrap page' }, h('h1', {}, 'Settings'),
    block('Sample mode', DEMO ? 'This preview only holds made-up clients and cannot open files. The installed app has the settings for replacing the client list, saving an encrypted copy to Google Drive, changing the passphrase and automatic locking.' : 'Leave the sample to open your own client list.',
      !DEMO && h('button', { className: 'primary', onclick: () => { S.sample = false; S.data = null; boot(); } }, 'Leave the sample')), themePicker());
  return h('main', { className: 'wrap page' }, h('h1', {}, 'Settings'),
    block('Encrypted copy in Google Drive', `This list was saved ${dateText(new Date(S.savedAt || Date.now()))}. Save the encrypted copy to your Google Drive, then open it from Drive on your other device with the same passphrase.`,
      h('button', { className: 'primary', onclick: shareCopy }, 'Save encrypted copy'), fileButton('Open copy from Drive', (f) => openFile(f, err), 'quiet')),
    block('Client list', `${plural(clients.length, 'client')} from ${S.data.source}. When your Excel file changes, open it here to replace the list.`, fileButton('Open updated Excel file', (f) => openFile(f, err), 'quiet')),
    err,
    block('Birthdays in your calendar', 'Make a calendar file so birthdays show in your calendar and its widget. It holds only given names, days and months.', h('button', { className: 'quiet', onclick: () => { S.view = 'calendar'; main(); scrollTo(0, 0); } }, 'Add birthdays to calendar')),
    h('section', { className: 'block' }, h('h2', {}, 'Automatic lock'), field('Lock when not used for', select('autolock', [[1, '1 minute'], [3, '3 minutes'], [10, '10 minutes'], [0, 'Never on this device']], S.autoLock, (v) => (v === '0' ? neverLock() : setAutoLock(+v)))),
      h('p', { className: 'note' }, S.autoLock === 0 ? 'Anyone who can open this unlocked device can open your client list. Tap Lock at the top to ask for the passphrase next time.' : 'It also locks one minute after you switch to another app. This choice applies to this device only.')),
    S.data.review && reviewSettings(),
    themePicker(),
    block('Passphrase', 'After a change, save a new encrypted copy to Google Drive and delete the old copies there, because they still open with the old passphrase.', h('button', { className: 'quiet', onclick: changePassphrase }, 'Change passphrase')),
    block('Remove from this device', 'Erases the encrypted list from this device only.', h('button', { className: 'danger', onclick: eraseDialog }, 'Erase')));
}
// S.data.calendar remembers, by client, the names corrected here and a random label for each event. The ID itself
// never goes in the calendar file, not even scrambled, because scrambled IDs can be worked out again.
function calendarScreen() {
  const saved = S.data.calendar ||= {};
  const people = clients.filter((c) => c.p.ok).map((c) => {
    const key = `${c.p.id} ${c.name}`, old = saved[key], guess = givenName(c.name);
    return { c, key, name: old?.name ?? guess.name, guess: guess.name, sure: guess.sure || old?.name !== undefined, on: !old?.off };
  }).sort((a, b) => a.sure - b.sure || a.c.name.localeCompare(b.c.name));
  const unsure = people.filter((x) => !x.sure).length, err = errorBox();
  const count = h('p', { className: 'note', role: 'status' }), boxes = [];
  const update = () => { count.textContent = `${plural(people.filter((x) => x.on).length, 'client')} selected`; };
  const setAll = (test) => { people.forEach((x, i) => { x.on = test(x); boxes[i].checked = x.on; }); update(); };
  const rows = people.map((x, i) => h('li', {},
    boxes[i] = h('input', { type: 'checkbox', checked: x.on, 'aria-label': `Include ${x.c.name}`, onchange: (e) => { x.on = e.target.checked; update(); } }),
    h('span', { className: 'who' }, h('span', {}, x.c.name), !x.sure && h('strong', { className: 'check' }, 'Check this name')),
    h('input', { type: 'text', value: x.name, autocomplete: 'off', 'aria-label': `Given name of ${x.c.name}`, oninput: (e) => { x.name = e.target.value; } })));
  const go = h('button', { className: 'primary', onclick: async () => {
    const chosen = people.filter((x) => x.on);
    err.textContent = !chosen.length ? 'Select at least one client.' : chosen.some((x) => !x.name.trim()) ? 'One of the selected clients has no name. Type one or untick that client.' : '';
    if (err.textContent) return;
    for (const x of people) {
      const e = saved[x.key] ||= { uid: crypto.randomUUID() };
      x.on ? delete e.off : e.off = true;
      if (x.name.trim() && (x.name.trim() !== x.guess || !x.sure)) e.name = x.name.trim(); else if (x.name.trim() === x.guess) delete e.name;
    }
    const file = new File([toIcs(chosen.map((x) => ({ uid: saved[x.key].uid, name: x.name.trim(), p: x.c.p })), S.reminder)], 'client-birthdays.ics', { type: 'text/calendar' });
    await persist();
    await saveFile(file, 'Calendar file downloaded. Import it into your calendar.');
  } }, 'Make calendar file');
  update();
  return h('main', { className: 'wrap page' }, h('h1', {}, 'Add birthdays to calendar'),
    h('p', {}, 'Only the names below, with the day and month, go into the file. ID numbers, birth years and everything else stay in this app. The file is not encrypted.'),
    unsure > 0 && h('p', { className: 'warn' }, `${plural(unsure, 'name')} did not match a known pattern. ${unsure === 1 ? 'It is' : 'They are'} listed first, so please check ${unsure === 1 ? 'it' : 'them'}.`),
    h('div', { className: 'filters' }, field('Remind me', select('reminder', [['day', 'On the day, 9 am'], ['before', 'The day before, 9 am'], ['none', 'No reminder']], S.reminder, (v) => { S.reminder = v; }))),
    h('div', { className: 'actions' }, go, h('button', { className: 'quiet', onclick: () => setAll(() => true) }, 'Select all'), h('button', { className: 'quiet', onclick: () => setAll(() => false) }, 'Select none')),
    err, count, h('ul', { className: 'names' }, rows));
}
async function setAutoLock(minutes) {
  S.autoLock = minutes; touch(); await rememberDevice(); main();
}
function neverLock() {
  const d = dialog('Never lock on this device?', h('div', {},
    h('p', {}, 'The app will open straight to your client list, even after your phone restarts. Your device\'s own screen lock becomes the only protection on this device.'),
    h('p', {}, 'Do not use this on a shared computer or a device without a screen lock. The copy in Google Drive stays encrypted.'),
    h('div', { className: 'actions' }, h('button', { className: 'primary', onclick: async () => { await setAutoLock(0); d.close(); } }, 'Never lock'))));
  d.addEventListener('close', main); // puts the menu back if nothing was chosen
}
async function shareCopy() {
  const record = await vault.loadRecord(), name = `client-birthdays-vault-${record.savedAt.slice(0, 10)}.txt`;
  const file = new File([JSON.stringify(record)], name, { type: 'text/plain' });
  await saveFile(file, 'Encrypted copy downloaded. Upload it to your Google Drive.');
}
async function saveFile(file, done) {
  if (navigator.canShare?.({ files: [file] })) {
    picking = true;
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } finally { picking = false; }
  }
  const url = URL.createObjectURL(file);
  h('a', { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
  toast(done);
}
function changePassphrase() {
  const old = secretInput('old-pass', 'current-password');
  const d = dialog('Change passphrase', h('div', {}, field('Current passphrase', old), newPassphraseForm('Change passphrase', async (pass, err) => {
    try { await vault.open(await vault.loadRecord(), old.value); } catch { err.textContent = 'The current passphrase is not right.'; return; }
    S.lock = await vault.newLock(pass);
    await persist(); await rememberDevice(); d.close(); main(); toast('Passphrase changed. Save a new encrypted copy to Google Drive.');
  })));
}

async function boot() {
  if (DEMO) return startSample();
  if (self !== top) return gate('Client birthdays', h('p', {}, 'For your safety, this app does not run inside another page.'));
  let record = null;
  try { record = await vault.loadRecord(); } catch { return gate('Client birthdays', h('p', {}, 'This browser is blocking storage. Turn off private browsing and open the app again.')); }
  if (!record) return welcome();
  try {
    const device = await vault.loadDevice();
    S.autoLock = device?.autoLock ?? null;
    if (device?.autoLock === 0 && device.lock?.salt === record.salt) {
      S.data = await vault.openWith(record, device.lock); S.lock = device.lock; S.savedAt = record.savedAt;
      return start();
    }
  } catch { S.data = S.lock = null; }
  unlockScreen(record);
}
if (!DEMO && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
paintFrame();
boot();
