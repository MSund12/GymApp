import { isValidDate, parseWeight, today, type WeightEntry } from './weight';

// Parse quoted CSV fields, including escaped quotes and Windows line endings.
function readRows(csv: string) {
  const rows: { cells: string[]; line: number }[] = [];
  let cells: string[] = [];
  let field = '';
  let quoted = false;
  let closedQuote = false;
  let line = 1;
  let rowLine = 1;
  const input = csv.replace(/^\uFEFF/, '');

  function finishRow() {
    cells.push(field.trim());
    if (cells.some((cell) => cell !== '')) rows.push({ cells, line: rowLine });
    cells = [];
    field = '';
    closedQuote = false;
  }

  for (let index = 0; index < input.length; index++) {
    const char = input[index];
    if (quoted) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          field += '"';
          index++;
        } else {
          quoted = false;
          closedQuote = true;
        }
      } else {
        field += char;
        if (char === '\n' || (char === '\r' && input[index + 1] !== '\n')) line++;
      }
    } else if (char === ',') {
      cells.push(field.trim());
      field = '';
      closedQuote = false;
    } else if (char === '\n' || char === '\r') {
      finishRow();
      if (char === '\r' && input[index + 1] === '\n') index++;
      rowLine = ++line;
    } else if (char === '"' && !closedQuote && field.trim() === '') {
      quoted = true;
      field = '';
    } else if (char === '"' || (closedQuote && char.trim() !== '')) {
      throw new Error(`Line ${line}: invalid CSV quoting.`);
    } else if (!closedQuote) {
      field += char;
    }
  }
  if (quoted) throw new Error(`Line ${rowLine}: a quoted field is missing its closing quote.`);
  finishRow();
  return rows;
}

export function parseWeightCsv(csv: string, latestDate = today()): WeightEntry[] {
  const [header, ...rows] = readRows(csv);
  const headers = header?.cells.map((cell) => cell.toLowerCase().replace(/\s+/g, ' ')) ?? [];
  const dateColumn = headers.indexOf('date');
  const weightColumn = headers.indexOf('weight (kg)');
  if (headers.length !== 2 || dateColumn === -1 || weightColumn === -1) {
    throw new Error('Use a CSV with two columns: Date,Weight (kg). Dates must use YYYY-MM-DD.');
  }
  if (!rows.length) throw new Error('The CSV has no weight entries to import.');

  const entries = new Map<string, WeightEntry>();
  for (const { cells, line } of rows) {
    if (cells.length !== 2) throw new Error(`Line ${line}: expected a date and a weight in kg.`);
    const date = cells[dateColumn];
    if (!isValidDate(date) || date > latestDate) {
      throw new Error(`Line ${line}: use a valid date in YYYY-MM-DD format, today or earlier.`);
    }
    const kilograms = parseWeight(cells[weightColumn], 'kg');
    if (kilograms === null) {
      throw new Error(`Line ${line}: weight must be greater than 0 and no more than 1,000 kg, with up to 2 decimal places.`);
    }
    // Match manual entry behavior: the last weight for a date wins.
    entries.set(date, { date, kilograms });
  }
  return [...entries.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function mergeWeightEntries(existing: WeightEntry[], imported: WeightEntry[]) {
  const entries = new Map(existing.map((entry) => [entry.date, entry]));
  for (const entry of imported) entries.set(entry.date, entry);
  return [...entries.values()].sort((a, b) => a.date.localeCompare(b.date));
}
