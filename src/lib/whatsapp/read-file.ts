import type { WorkSheet } from "xlsx";
import { MOST_PEOPLE, tableFrom, type Table } from "./contacts";

const LARGEST = 10 * 1024 * 1024;
export class ListProblem extends Error {}

/** Excel keeps long numbers as numbers and shows 6281234567890 as 6.28123E+12. The number itself is still whole. */
function cellsOf(sheet: WorkSheet, decode: (range: string) => { s: { r: number; c: number }; e: { r: number; c: number } }, encode: (cell: { r: number; c: number }) => string): string[][] {
  const reference = sheet["!ref"];
  if (!reference) return [];
  const { s: start, e: end } = decode(reference);
  const rows: string[][] = [];
  for (let r = start.r; r <= Math.min(end.r, start.r + MOST_PEOPLE + 50); r += 1) {
    const row: string[] = [];
    for (let c = start.c; c <= Math.min(end.c, start.c + 60); c += 1) {
      const cell = sheet[encode({ r, c })] as { t?: string; v?: unknown; w?: string } | undefined;
      const whole = cell?.t === "n" && typeof cell.v === "number" && Number.isSafeInteger(cell.v) && Math.abs(cell.v) >= 1e9;
      row.push(!cell || cell.v === undefined || cell.t === "e" ? "" : whole ? String(cell.v) : (cell.w ?? String(cell.v)));
    }
    rows.push(row);
  }
  return rows;
}

function decodeText(bytes: ArrayBuffer): string {
  const start = new Uint8Array(bytes.slice(0, 2));
  if (start[0] === 0xff && start[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Older versions of Excel write CSV files this way.
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** Reads a list of people from an Excel or CSV file. The file is read on this device. */
export async function readList(file: File): Promise<Table> {
  if (file.size > LARGEST) throw new ListProblem("This file is larger than 10 MB. Keep only the columns you need and try again.");
  const bytes = await file.arrayBuffer();
  let cells: string[][];
  if (/\.(csv|tsv|txt)$/i.test(file.name)) {
    const { default: Papa } = await import("papaparse");
    cells = Papa.parse<string[]>(decodeText(bytes).replace(/^\uFEFF/, ""), { skipEmptyLines: "greedy" }).data;
  } else if (/\.(xlsx|xls|xlsm|ods)$/i.test(file.name)) {
    const XLSX = await import("xlsx");
    let book;
    try {
      book = XLSX.read(bytes, { type: "array", cellFormula: false, cellHTML: false, sheetRows: MOST_PEOPLE + 60 });
    } catch {
      throw new ListProblem("This file can't be opened. If it has a password, save a copy without one.");
    }
    cells = [];
    for (const name of book.SheetNames) {
      const sheet = book.Sheets[name];
      cells = sheet ? cellsOf(sheet, XLSX.utils.decode_range, XLSX.utils.encode_cell) : [];
      // The first sheet with something in it.
      if (cells.some((row) => row.some((cell) => cell.trim()))) break;
    }
  } else {
    throw new ListProblem("Use an Excel file (.xlsx, .xls) or a CSV file.");
  }
  const table = tableFrom(cells);
  if (table.rows.length === 0) throw new ListProblem("There are no people in this file. The first row holds the headings, and the people follow below.");
  if (table.rows.length > MOST_PEOPLE) throw new ListProblem(`This list has more than ${MOST_PEOPLE.toLocaleString("en-US")} people. Split it into smaller files.`);
  return table;
}
