// Reads policy dates and works out how long a policy has run.
const MON = { jan: 1, feb: 2, mar: 3, mac: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, ogo: 8, ogos: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dis: 12 };

// Accepts 5 May 2020, 05-May-20, 5/5/2020 (day first, as in Malaysia), 2020-05-05 and May 2020.
export function parseDate(text) {
  const s = String(text ?? '').trim().replace(/\s+\d{1,2}:\d{2}(:\d{2})?.*$/, '');
  let m, y, mo, d;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) [, y, mo, d] = m;
  else if ((m = s.match(/^(\d{1,2})[-/.\s](\d{1,2})[-/.\s](\d{4}|\d{2})$/))) [, d, mo, y] = m;
  else if ((m = s.match(/^(?:(\d{1,2})(?:st|nd|rd|th)?[-/.\s]+)?([a-z]{3,9})\.?[-/,\s]+(\d{4}|\d{2})$/i))) { d = m[1] || 1; mo = MON[m[2].toLowerCase()] || MON[m[2].slice(0, 3).toLowerCase()]; y = m[3]; }
  else return null;
  y = +y; mo = +mo; d = +d;
  if (y < 100) y += y > 69 ? 1900 : 2000;
  const date = new Date(y, mo - 1, d);
  return y >= 1900 && y <= 2150 && date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}

export function addYears(date, n) {
  const y = date.getFullYear() + n, last = new Date(y, date.getMonth() + 1, 0).getDate();
  return new Date(y, date.getMonth(), Math.min(date.getDate(), last));
}
export function fullYears(from, to) {
  const n = to.getFullYear() - from.getFullYear();
  return addYears(from, n) > to ? n - 1 : n;
}

export const STATUS = { contacted: 'Contacted', upgraded: 'Upgraded', declined: 'Not interested' };
export const MESSAGE = 'Hi {name}, your {plan} policy has now been running for {years} years. Would you like a short review to check that it still suits your needs?';
export const newReview = (columns, rows) => ({ ...guessColumns(columns, rows), years: 1, v: 2, marks: {}, message: MESSAGE });

// Finds the start date and plan type columns. Columns are kept by heading, so they survive a new Excel file.
export function guessColumns(columns, rows) {
  const share = (i) => { const filled = rows.filter((r) => r[i]); return filled.length ? filled.filter((r) => parseDate(r[i])).length / filled.length : 0; };
  const dates = columns.map((c, i) => i).filter((i) => share(i) > 0.5 && !/birth|lahir|\bdob\b|expir|matur|tamat|\bend\b|luput/i.test(columns[i].name));
  const named = dates.find((i) => /start|mula|commence|incept|effective|issue|kuat\s?kuasa|\bdoc\b|\brcd\b/i.test(columns[i].name));
  const start = named ?? (dates.length === 1 ? dates[0] : -1);
  const plan = columns.findIndex((c, i) => i !== start && /plan|pelan|product|produk|type|jenis|policy|polisi|\bpolis\b/i.test(c.name) && !/\bno\b|number|nombor|date|tarikh|status|premium|amount|sum/i.test(c.name)
    && new Set(rows.map((r) => r[i].toLowerCase())).size <= 40);
  return { start: columns[start]?.name ?? '', plan: columns[plan]?.name ?? '' };
}
const planKey = (plan) => plan.trim().toLowerCase();
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

// One entry per policy. State is: due, soon (within 90 days), later, contacted, closed or unknown (no readable date).
export function buildPolicies(clients, columns, review, today = new Date()) {
  const col = (name) => (name ? columns.findIndex((c) => c.name === name) : -1), s = col(review.start), p = col(review.plan), out = [];
  if (s < 0) return out;
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  for (const client of clients) {
    const seen = new Set();
    for (const row of client.rows) {
      const plan = p < 0 ? '' : row[p], start = parseDate(row[s]);
      const key = [client.p.ok ? client.p.id : client.name.toLowerCase(), planKey(plan), start ? dayKey(start) : row[s]].join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      const policy = { client, row, plan, start, key, mark: review.marks[key]?.status === 'none' ? undefined : review.marks[key] };
      out.push(policy);
      if (!start) { policy.state = 'unknown'; continue; }
      policy.limit = review.years;
      policy.years = Math.max(0, fullYears(start, now));
      policy.due = addYears(start, policy.limit);
      const closed = policy.mark && policy.mark.status !== 'contacted';
      if (closed) { // comes back for review after the same number of years again
        const [y, m, d] = policy.mark.on.split('-').map(Number), again = addYears(new Date(y, m - 1, d), policy.limit);
        if (again > policy.due) policy.due = again;
      }
      policy.days = Math.round((policy.due - now) / 864e5);
      policy.state = policy.mark?.status === 'contacted' ? 'contacted' : closed && policy.days > 0 ? 'closed' : policy.days <= 0 ? 'due' : policy.days <= 90 ? 'soon' : 'later';
    }
  }
  return out.sort((a, b) => (a.days ?? 1e9) - (b.days ?? 1e9) || a.client.name.localeCompare(b.client.name));
}
export const markedOn = dayKey;
// Joins the marks made on two devices. The later mark wins.
export function mergeMarks(a = {}, b = {}) {
  const out = { ...a };
  for (const [k, m] of Object.entries(b)) if (!out[k] || (m.at || 0) > (out[k].at || 0)) out[k] = m;
  return out;
}
export const fillMessage = (text, { name, plan, years }) => text.replace(/\{name\}/g, name).replace(/\{plan\} ?/g, plan ? plan + ' ' : '').replace(/\{years\} years/g, years === 1 ? '1 year' : `${years} years`).replace(/\{years\}/g, years);
