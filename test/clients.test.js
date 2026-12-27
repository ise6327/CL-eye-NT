import test from 'node:test';
import assert from 'node:assert/strict';
import { buildClients, valuesOf } from '../src/clients.js';
const map = { id: 1, name: 0 }, now = new Date(2026, 11, 27);
const build = (...rows) => buildClients({ rows, map }, now);

test('same ID and name become one client that keeps every record', () => {
  const c = build(['Ali bin Abu', '900514-10-5521', 'Life'], ['Siti', '880101-10-5522', 'Life'], ['ALI  B. ABU', '900514105521', 'Motor']);
  assert.equal(c.length, 2);
  assert.deepEqual(valuesOf(c[0], 2), ['Life', 'Motor']);
  assert.equal(c[0].problem, null);
});
test('same ID with a different name stays separate and is flagged', () => {
  const c = build(['Ali', '900514-10-5521'], ['Siti', '900514-10-5521']);
  assert.equal(c.length, 2);
  assert.ok(c.every((x) => /different name/.test(x.problem)));
});
test('clients without a valid ID are never merged', () => assert.equal(build(['Ali', ''], ['Ali', '']).length, 2));
