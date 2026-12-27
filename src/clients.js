// Turns rows into clients. Rows with the same ID and the same name are one client with several records.
import { parseId, nextBirthday, ageOn } from './mykad.js';

// Ignores case, spacing, punctuation and the ways bin, binti, a/l and a/p are written.
const nameKey = (s) => s.toLowerCase().replace(/\b(bin|binti|bt|bte|b|a\s*\/\s*[lp]|[as]\s*\/\s*o|d\s*\/\s*o)\b\.?/g, ' ').replace(/[^\p{L}\p{N}]/gu, '');

export function buildClients({ rows, map }, today = new Date()) {
  const byId = new Map(), clients = [];
  for (const row of rows) {
    const p = parseId(row[map.id], today), name = row[map.name] || 'No name';
    if (!p.ok) { clients.push({ rows: [row], name, p, problem: p.problem }); continue; }
    const same = byId.get(p.id) || [], found = same.find((c) => nameKey(c.name) === nameKey(name));
    if (found) { found.rows.push(row); found.problem ||= p.problem; continue; }
    const c = { rows: [row], name, p, problem: p.problem, next: nextBirthday(p, today), age: ageOn(p, today) };
    clients.push(c);
    byId.set(p.id, [...same, c]);
  }
  for (const same of byId.values()) if (same.length > 1) same.forEach((c) => { c.problem = 'Same ID number as a client with a different name'; });
  return clients;
}

// Different values a client has in one column, in the order they appear.
export const valuesOf = (c, i) => [...new Map(c.rows.map((r) => [r[i].toLowerCase(), r[i]])).values()];
