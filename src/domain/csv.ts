export type CsvValue = string | number | null;

/*
 * CSV as RFC 4180 describes it, with a byte order mark so spreadsheet programs read accents
 * correctly.
 */

const BOM = '\uFEFF';

/** A spreadsheet would run text that starts like a formula, so it is kept as text. */
const STARTS_A_FORMULA = /^[=+\-@\t\r]/;

function cell(value: CsvValue): string {
  if (value === null) return '';
  if (typeof value === 'number') return String(value);

  const text = STARTS_A_FORMULA.test(value) ? `'${value}` : value;
  return /[",\r\n]|^ | $/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(header: readonly string[], rows: readonly (readonly CsvValue[])[]): string {
  return BOM + [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
