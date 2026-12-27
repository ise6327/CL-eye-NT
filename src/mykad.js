// Reads a Malaysian MyKad number: YYMMDD-PB-###G
const STATES = {
  Johor: '01 21 22 23 24', Kedah: '02 25 26 27', Kelantan: '03 28 29', Melaka: '04 30',
  'Negeri Sembilan': '05 31 59', Pahang: '06 32 33', 'Pulau Pinang': '07 34 35',
  Perak: '08 36 37 38 39', Perlis: '09 40', Selangor: '10 41 42 43 44', Terengganu: '11 45 46',
  Sabah: '12 47 48 49', Sarawak: '13 50 51 52 53', 'Kuala Lumpur': '14 54 55 56 57',
  Labuan: '15 58', Putrajaya: '16',
};
const PLACE = {};
for (const [state, codes] of Object.entries(STATES)) for (const c of codes.split(' ')) PLACE[c] = state;

export function parseId(value, today = new Date()) {
  const raw = String(value ?? '').trim();
  if (!raw) return { ok: false, problem: 'No ID number' };
  let d = raw.replace(/[\s\-–.\/]/g, '');
  if (!/^\d+$/.test(d)) return { ok: false, problem: 'ID contains letters or symbols' };
  // Excel drops leading zeros from number cells, so 000101… arrives as 101…
  const restored = d.length >= 9 && d.length < 12;
  if (restored) d = d.padStart(12, '0');
  if (d.length !== 12) return { ok: false, problem: `ID has ${d.length} digits, not 12` };

  const yy = +d.slice(0, 2), month = +d.slice(2, 4), day = +d.slice(4, 6);
  // Two-digit year: take the most recent year that is not in the future.
  let year = 2000 + yy;
  if (new Date(year, month - 1, day) > today) year -= 100;
  const date = new Date(year, month - 1, day);
  if (month < 1 || month > 12 || date.getMonth() !== month - 1 || date.getDate() !== day)
    return { ok: false, problem: 'First six digits are not a real date' };

  const code = d.slice(6, 8);
  return {
    ok: true, id: d, year, month, day,
    gender: +d[11] % 2 ? 'Male' : 'Female',
    birthplace: PLACE[code] || (+code >= 60 ? 'Outside Malaysia' : 'Unknown'),
    problem: restored ? 'Leading zero was missing from the ID and has been put back' : null,
  };
}

export const formatId = (d) => `${d.slice(0, 6)}-${d.slice(6, 8)}-${d.slice(8)}`;

const isLeap = (y) => new Date(y, 1, 29).getMonth() === 1;
// The birthday in a given year. 29 February falls on 28 February in ordinary years.
export function birthdayIn(p, year) {
  const day = p.month === 2 && p.day === 29 && !isLeap(year) ? 28 : p.day;
  return new Date(year, p.month - 1, day);
}
const midnight = (t) => new Date(t.getFullYear(), t.getMonth(), t.getDate());
export function nextBirthday(p, today = new Date()) {
  const t = midnight(today);
  let date = birthdayIn(p, t.getFullYear());
  if (date < t) date = birthdayIn(p, t.getFullYear() + 1);
  return { date, days: Math.round((date - t) / 864e5), turns: date.getFullYear() - p.year };
}
export function ageOn(p, today = new Date()) {
  return today.getFullYear() - p.year - (birthdayIn(p, today.getFullYear()) > midnight(today) ? 1 : 0);
}
