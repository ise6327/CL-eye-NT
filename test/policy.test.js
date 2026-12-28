import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDate, addYears, fullYears } from '../src/policy.js';
const f = (s) => { const d = parseDate(s); return d && [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
test('reads the usual date formats, day first', () => {
  for (const s of ['5 May 2020', '05/05/2020', '5-5-20', '2020-05-05', '05-May-20', '5 Mei 2020', '5.5.2020', '2020-05-05 00:00:00']) assert.equal(f(s), '2020-5-5', s);
  assert.equal(f('03/04/2019'), '2019-4-3'); assert.equal(f('1 Mac 2018'), '2018-3-1'); assert.equal(f('12 September 2021'), '2021-9-12');
  assert.equal(f('Jun 2019'), '2019-6-1');
});
test('refuses what is not a date', () => { for (const s of ['', 'Life', '900514105521', '31/02/2020', '13/13/2020', '5000', '5 Plan 2020']) assert.equal(f(s), null, s); });
test('counts full years', () => {
  assert.equal(fullYears(new Date(2020, 4, 5), new Date(2025, 4, 4)), 4); assert.equal(fullYears(new Date(2020, 4, 5), new Date(2025, 4, 5)), 5);
  assert.equal(addYears(new Date(2020, 1, 29), 1).getDate(), 28);
});

import { buildPolicies, guessColumns, newReview, fillMessage, mergeMarks, MESSAGE } from '../src/policy.js';
import { buildClients } from '../src/clients.js';
const five = (c, r) => ({ ...newReview(c, r), years: 5 });
const columns = ['Name', 'IC', 'DOB', 'Policy no', 'Policy type', 'Start date', 'Maturity date'].map((name) => ({ name })), now = new Date(2026, 11, 28);
const row = (name, id, plan, start) => [name, id, '14/05/1990', 'P1', plan, start, '01/01/2050'];
const rows = [row('Ali', '900514-10-5521', 'Life', '28/12/2021'), row('Ali', '900514-10-5521', 'Medical', '1/2/2022'), row('Siti', '880101-10-5522', 'Life', '1/1/2026'), row('Zed', '', 'Life', 'soon'), row('Ali', '900514-10-5521', 'Life', '28 Dec 2021')];
const run = (review) => buildPolicies(buildClients({ rows, map: { id: 1, name: 0 } }, now), columns, review, now);
test('finds the start date and plan type columns', () => assert.deepEqual(guessColumns(columns, rows), { start: 'Start date', plan: 'Policy type' }));
test('sorts policies into due, soon, later and unknown, once each', () => {
  const list = run(five(columns, rows));
  assert.deepEqual(list.map((x) => [x.client.name, x.plan, x.state]), [['Ali', 'Life', 'due'], ['Ali', 'Medical', 'soon'], ['Siti', 'Life', 'later'], ['Zed', 'Life', 'unknown']]);
  assert.equal(list[0].years, 5);
});
test('the number of years can be changed', () => assert.deepEqual(run({ ...newReview(columns, rows), years: 3 }).map((x) => x.state), ['due', 'due', 'later', 'unknown']));
test('marks from two devices are joined and the later one wins', () => assert.deepEqual(mergeMarks({ a: { status: 'contacted', at: 1 }, b: { status: 'none', at: 9 } }, { a: { status: 'upgraded', at: 2 }, b: { status: 'contacted', at: 3 }, c: { status: 'contacted', at: 1 } }), { a: { status: 'upgraded', at: 2 }, b: { status: 'none', at: 9 }, c: { status: 'contacted', at: 1 } }));
test('marks move a policy, and closed ones come back after the same number of years', () => {
  const review = five(columns, rows), key = run(review)[0].key;
  const state = (status, on) => run({ ...review, marks: { [key]: { status, on } } }).find((x) => x.key === key).state;
  assert.equal(state('contacted', '2026-12-28'), 'contacted'); assert.equal(state('declined', '2026-12-28'), 'closed'); assert.equal(state('upgraded', '2021-12-28'), 'due');
});
test('message', () => {
  assert.match(fillMessage(MESSAGE, { name: 'Ali', plan: 'Life', years: 5 }), /^Hi Ali, your Life policy has now been running for 5 years\./);
  assert.match(fillMessage(MESSAGE, { name: 'Ali', plan: '', years: 1 }), /your policy has now been running for 1 year\./);
});
