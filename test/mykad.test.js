import test from 'node:test';
import assert from 'node:assert/strict';
import { parseId, nextBirthday, ageOn } from '../src/mykad.js';
import { analyse, parseCsv } from '../src/sheet.js';
const now = new Date(2026, 11, 27, 15);
const ymd = (v) => { const p = parseId(v, now); return p.ok ? [p.year, p.month, p.day] : p.problem; };

test('reads the birthday in every way an ID is written', () => {
  for (const v of ['900514-10-5521', '900514105521', '900514 10 5521', 900514105521]) assert.deepEqual(ymd(v), [1990, 5, 14]);
});
test('picks the century', () => {
  assert.deepEqual(ymd('050101-10-1234'), [2005, 1, 1]);
  assert.deepEqual(ymd('261227-10-1234'), [2026, 12, 27]);
  assert.deepEqual(ymd('261228-10-1234'), [1926, 12, 28]);
});
test('restores leading zeros that Excel dropped, and says so', () => {
  assert.deepEqual(ymd(50101101234), [2005, 1, 1]);
  assert.deepEqual(ymd(101101234), [2000, 1, 1]);
  assert.match(parseId(50101101234, now).problem, /zero/);
});
test('rejects IDs that are not valid', () => {
  for (const v of ['', null, 'A1234567', '881332105512', '900230105512', '90051410552', '9005141055211']) assert.equal(parseId(v, now).ok, false, String(v));
});
test('gender and birthplace', () => {
  const p = parseId('900514-14-5521', now);
  assert.equal(p.gender, 'Male'); assert.equal(p.birthplace, 'Kuala Lumpur');
  assert.equal(parseId('900514-01-5522', now).gender, 'Female');
});
test('next birthday, age and the year end', () => {
  const jan = parseId('900102-10-5521', now), today = parseId('901227-10-5521', now), leap = parseId('960229-10-5521', now);
  assert.equal(nextBirthday(jan, now).days, 6); assert.equal(nextBirthday(jan, now).turns, 37); assert.equal(ageOn(jan, now), 36);
  assert.equal(nextBirthday(today, now).days, 0); assert.equal(ageOn(today, now), 36);
  assert.equal(nextBirthday(leap, now).date.getDate(), 28);
  assert.equal(nextBirthday(leap, new Date(2028, 0, 5)).date.getDate(), 29);
});
test('finds columns below a title row, even when the first client has no ID', () => {
  const a = analyse({ rows: [['MY CLIENTS 2026'], [], ['No', 'Nama', 'No. K/P', 'Tel', 'Bank acc'], ['1', 'Ali', '', '012', '55'], ['2', 'Siti', '900514105521', '013', '66']] });
  assert.deepEqual(a.map, { id: 2, name: 1, phone: 3 });
  assert.equal(a.rows.length, 2);
  assert.deepEqual(a.columns.map((c) => c.mode), ['show', 'show', 'mask', 'show', 'mask']);
});
test('csv with quotes', () => assert.deepEqual(parseCsv('a;b\r\n"x;1";"say ""hi"""\n'), [['a', 'b'], ['x;1', 'say "hi"']]));
