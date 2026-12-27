// Writes birthdays as a calendar file. It holds only a given name, a day and a month:
// no birth year, no ID number and nothing derived from the ID.
import { nextBirthday } from './mykad.js';

export const REMINDERS = { none: null, day: 'PT9H', before: '-PT15H' }; // 9 am on the day, 9 am the day before
const p2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
const escape = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' ').trim();

// The format allows at most 75 bytes on a line.
function fold(line) {
  const out = [];
  let part = '', size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 74) { out.push(part); part = ' '; size = 1; }
    part += ch; size += n;
  }
  return [...out, part].join('\r\n');
}

export function toIcs(people, reminder = 'day', now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), alarm = REMINDERS[reminder];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Client birthdays//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Client birthdays'];
  for (const { uid, name, p } of people) {
    const d = nextBirthday(p, now).date, end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), title = `Birthday: ${escape(name)}`;
    // 29 February repeats on the last day of February.
    const rule = p.month === 2 && p.day === 29 ? 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'FREQ=YEARLY';
    lines.push('BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(d)}`, `DTEND;VALUE=DATE:${ymd(end)}`, `RRULE:${rule}`, `SUMMARY:${title}`, 'TRANSP:TRANSPARENT', 'CLASS:PRIVATE');
    if (alarm) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, `TRIGGER:${alarm}`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
