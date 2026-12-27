import test from 'node:test';
import assert from 'node:assert/strict';
import { givenName } from '../src/names.js';
import { toIcs } from '../src/calendar.js';
import { parseId } from '../src/mykad.js';

test('given names that follow a known pattern', () => {
  for (const [full, given] of Object.entries({
    'MUHAMMAD FAIZ BIN AHMAD': 'Muhammad Faiz', 'Nurul Aisyah binti Abd Rahman': 'Nurul Aisyah', 'Siti Zaleha Bt. Omar': 'Siti Zaleha',
    'Wan Azlan b. Wan Daud': 'Wan Azlan', 'KAVITHA A/P RAMAN': 'Kavitha', 'Suresh Kumar a/l Muthu': 'Suresh Kumar', 'Priya D/O Nair': 'Priya', 'Arun a / l Raj': 'Arun',
    'Jugah anak Barieng': 'Jugah', 'Lina ak Jimbau': 'Lina', 'Harpreet Singh a/l Baldev Singh': 'Harpreet', 'Simran Kaur': 'Simran', 'Devi anak perempuan Maniam': 'Devi',
    'Tan Wei Ling': 'Wei Ling', 'NG SIEW LAN': 'Siew Lan', 'Michelle Tan Wei Ling': 'Michelle', 'Jason Lim': 'Jason', 'Lim Ah Kow @ Lim Kok Wei': 'Ah Kow',
    "Dato' Seri Ahmad Zaki bin Ismail": 'Ahmad Zaki', 'Tan Sri Lee Kok Hong': 'Kok Hong', 'Dr. Aminah binti Yusof': 'Aminah', 'Puan Hajah Rosnah binti Ali': 'Rosnah', Rosmah: 'Rosmah', "Nor'ain binti Said": "Nor'ain", "NOR'AIN BINTI SAID": "Nor'ain",
  })) assert.deepEqual(givenName(full), { name: given, sure: true }, full);
});
test('names with no clear pattern are marked for checking', () => {
  for (const n of ['Nurul Hafizah Rahman', 'Suresh Raman', 'Wan Mei Fong']) assert.equal(givenName(n).sure, false, n);
  assert.equal(givenName('').name, '');
});
test('calendar file holds only the name, day and month', () => {
  const now = new Date(2026, 11, 27), person = (id, name) => ({ uid: 'u' + name.length, name, p: parseId(id, now) });
  const ics = toIcs([person('900514-10-5521', 'Faiz'), person('960229-10-5521', 'A, B; C' + 'é'.repeat(60))], 'before', now);
  assert.match(ics, /DTSTART;VALUE=DATE:20270514\r\nDTEND;VALUE=DATE:20270515\r\nRRULE:FREQ=YEARLY\r\nSUMMARY:Birthday: Faiz\r\n/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270228\r\nDTEND;VALUE=DATE:20270301\r\nRRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1/);
  assert.match(ics, /A\\, B\\; C/); assert.match(ics, /TRIGGER:-PT15H/);
  assert.ok(!/1990|1996|5521/.test(ics));
  assert.ok(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
});
