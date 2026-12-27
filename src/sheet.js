// Turns an Excel or CSV file into plain text rows and guesses what each column is.
import readXlsx from 'read-excel-file/universal-single-thread';
import { parseId } from './mykad.js';

export class FileProblem extends Error {}
const fmtDate = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function cellText(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return isNaN(v) ? '' : fmtDate(v);
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'number') return Number.isInteger(v) ? v.toFixed(0) : String(+v.toPrecision(15));
  return String(v).trim();
}

export function parseCsv(text) {
  text = text.replace(/^\ufeff/, '');
  const first = text.slice(0, (text + '\n').indexOf('\n'));
  const sep = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export async function readSheets(buffer, name) {
  const b = new Uint8Array(buffer, 0, Math.min(8, buffer.byteLength));
  if (b[0] === 0xd0 && b[1] === 0xcf)
    throw new FileProblem('This Excel file is password-protected or in the old .xls format. In Excel, save a copy as .xlsx without a password, open that copy here, then delete it.');
  let sheets;
  if (b[0] === 0x50 && b[1] === 0x4b) {
    try { sheets = await readXlsx(new Blob([buffer])); }
    catch { throw new FileProblem('This Excel file could not be read. Try saving it again as .xlsx.'); }
  } else if (/\.csv$/i.test(name)) sheets = [{ sheet: name, data: parseCsv(new TextDecoder().decode(buffer)) }];
  else throw new FileProblem('Choose an Excel file (.xlsx), a .csv file, or an encrypted copy saved by this app.');
  sheets = sheets.map((s) => ({ name: s.sheet, rows: s.data.map((r) => r.map(cellText)) }))
    .filter((s) => s.rows.filter((r) => r.some(Boolean)).length > 1);
  if (!sheets.length) throw new FileProblem('No client rows were found in this file.');
  return sheets;
}

const NAME = /\b(name|nama)\b/i, PHONE = /phone|mobile|\btel|\bhp\b|h\/p|telefon|contact|whatsapp/i;
const SECRET = /account|akaun|\bacc\b|passport|pasport|salary|gaji|income|pendapatan|password|\bpin\b|card|\bkad\b|\bbank|\bic\b|nric|mykad|\bid\b/i;

export function analyse(sheet) {
  const width = Math.max(...sheet.rows.map((r) => r.length));
  const grid = sheet.rows.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ''));
  // The ID column is the one with the most values that read as a valid ID.
  let idCol = -1, best = 0;
  for (let c = 0; c < width; c++) {
    const n = grid.filter((r) => parseId(r[c]).ok).length;
    if (n > best) { best = n; idCol = c; }
  }
  // Headings are the closest filled row above the first valid ID.
  let head = idCol < 0 ? grid.findIndex((r) => r.filter(Boolean).length > 1) : grid.findIndex((r) => parseId(r[idCol]).ok) - 1;
  // Clients with a missing or bad ID can sit between the headings and the first valid ID.
  if (idCol >= 0) for (let i = head; i >= 0; i--) if (grid[i].some((v) => NAME.test(v))) { head = i; break; }
  while (head > 0 && !grid[head].some(Boolean)) head--;
  const seen = {};
  const columns = Array.from({ length: width }, (_, i) => {
    let name = (head >= 0 && grid[head][i]) || `Column ${i + 1}`;
    seen[name] = (seen[name] || 0) + 1;
    if (seen[name] > 1) name += ` (${seen[name]})`;
    return { name, mode: i === idCol || SECRET.test(name) ? 'mask' : 'show' };
  });
  const rows = grid.slice(head + 1).filter((r) => r.some(Boolean));
  const used = columns.map((c, i) => head >= 0 && !!grid[head][i] || rows.some((r) => r[i]));
  const keep = columns.map((_, i) => i).filter((i) => used[i]);
  const cols = keep.map((i) => columns[i]);
  let name = cols.findIndex((c) => NAME.test(c.name));
  if (name < 0) name = keep.findIndex((i) => i !== idCol && rows.filter((r) => /[a-z]{2}/i.test(r[i])).length > rows.length / 2);
  return {
    columns: cols, rows: rows.map((r) => keep.map((i) => r[i])),
    map: { id: keep.indexOf(idCol), name, phone: cols.findIndex((c) => PHONE.test(c.name) && !NAME.test(c.name)) },
  };
}
