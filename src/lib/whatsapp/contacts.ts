import { normalizePhone } from "@/lib/phone";

export type Table = { columns: string[]; rows: string[][] };
export const MOST_PEOPLE = 2000;

/** Makes a table out of the cells of a file: names for every column, no empty rows, and no two columns with one name. */
export function tableFrom(cells: readonly (readonly string[])[]): Table {
  const filled = cells.map((row) => row.map((cell) => cell.trim())).filter((row) => row.some(Boolean));
  const [first] = filled;
  if (!first) return { columns: [], rows: [] };
  // A list without headings starts with a person, and people have phone numbers.
  const headed = !first.some((cell) => normalizePhone(cell));
  const width = Math.max(...filled.map((row) => row.length));
  const taken = new Set<string>();
  const columns = Array.from({ length: width }, (_, index) => {
    const base = (headed ? first[index]?.replace(/[{}]/g, "").replace(/\s+/g, " ").trim() : "") || `column ${index + 1}`;
    let name = base;
    for (let copy = 2; taken.has(name.toLowerCase()); copy += 1) name = `${base} ${copy}`;
    taken.add(name.toLowerCase());
    return name;
  });
  const rows = (headed ? filled.slice(1) : filled).map((row) => columns.map((_, index) => row[index] ?? ""));
  // Columns that are empty from top to bottom are leftovers of formatting.
  const used = columns.map((_, index) => (headed && Boolean(first[index])) || rows.some((row) => row[index]));
  return { columns: columns.filter((_, index) => used[index]), rows: rows.map((row) => row.filter((_, index) => used[index])) };
}

/** The column in which most cells are phone numbers. Its name only decides between two that are equally good. */
export function phoneColumn({ columns, rows }: Table): number {
  let best = -1;
  let bestScore = 0;
  for (const [index, name] of columns.entries()) {
    const cells = rows.map((row) => row[index] ?? "").filter(Boolean);
    const share = cells.length ? cells.filter((cell) => normalizePhone(cell)).length / cells.length : 0;
    const score = share + (/\b(wa|whats\s?app|hp|no\.?\s?hp|handphone|tel[ep]\w*|phone|mobile|ponsel)\b/i.test(name) ? 0.2 : 0);
    if (share >= 0.3 && score > bestScore) {
      best = index;
      bestScore = score;
    }
  }
  return best;
}

export function nameColumn({ columns }: Table, phone: number): number {
  const named = columns.findIndex((name, index) => index !== phone && /\b(nama|name|panggilan|peserta)\b/i.test(name));
  return named >= 0 ? named : columns.findIndex((_, index) => index !== phone);
}

const BLANK = /\{\{\s*([^{}]+?)\s*\}\}/g;
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The names between {{ and }}, once each. */
export function blanksIn(template: string): string[] {
  const names: string[] = [];
  for (const [, name = ""] of template.matchAll(BLANK)) if (!names.some((one) => same(one, name))) names.push(name);
  return names;
}

/** Writes the message to one person. A blank that no column has stays as it is, so that it can't be overlooked. */
export function fill(template: string, columns: readonly string[], row: readonly string[]): string {
  return template.replace(BLANK, (whole, name: string) => {
    const index = columns.findIndex((column) => same(column, name));
    return index < 0 ? whole : (row[index] ?? "");
  });
}

export type Person = { id: number; phone: string | null; problem: "number" | "twice" | null; missing: string[] };

/** Everybody on the list, with the reason why somebody can't be written to. */
export function peopleIn({ columns, rows }: Table, phone: number, template: string): Person[] {
  const wanted = blanksIn(template).map((name) => ({ name, index: columns.findIndex((column) => same(column, name)) })).filter(({ index }) => index >= 0);
  const seen = new Set<string>();
  return rows.map((row, id) => {
    const number = normalizePhone(row[phone] ?? "");
    const twice = number !== null && seen.has(number);
    if (number) seen.add(number);
    return { id, phone: number, problem: number ? (twice ? "twice" : null) : "number", missing: wanted.filter(({ index }) => !row[index]).map(({ name }) => name) };
  });
}

export type OpenIn = "web" | "app";
/** wa.me works everywhere. The other address goes straight to the installed app and opens no tab on the way. */
export function chatLink(phone: string, message: string, openIn: OpenIn = "web"): string {
  const text = message.trim() ? encodeURIComponent(message.trim()) : "";
  return openIn === "app" ? `whatsapp://send?phone=${phone}${text && `&text=${text}`}` : `https://wa.me/${phone}${text && `?text=${text}`}`;
}

/** The list with what happened to everybody. A cell that begins like a formula gets an apostrophe, so that Excel shows it and doesn't run it. */
export function report({ columns, rows }: Table, status: (id: number) => string): string {
  const cell = (value: string) => {
    const safe = /^[=+\-@\t\r]/.test(value) && !/^[+-]?[\d\s().-]+$/.test(value) ? `'${value}` : value;
    return /[",;\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return `\uFEFF${[[...columns, "status"], ...rows.map((row, id) => [...row, status(id)])].map((row) => row.map(cell).join(",")).join("\r\n")}`;
}

/** Invented people. Their messages are for practice, and no chat opens for them. */
export const SAMPLE: Table = {
  columns: ["nama", "whatsapp", "kategori", "bib"],
  rows: [
    ["Rina Lestari", "0812-0000-0101", "5K", "1042"],
    ["Bagus Pratama", "0812-0000-0102", "10K", "2017"],
    ["Dewi Anggraini", "+62 812 0000 0103", "5K", "1043"],
    ["Yusuf Hidayat", "62812000001 04", "Half Marathon", "3105"],
    ["Maria Goreti", "0812-0000-0105", "10K", ""],
    ["Tono", "0812", "5K", "1044"],
  ],
};
export const FIRST_MESSAGE = "Halo {{nama}}, terima kasih sudah mendaftar kategori {{kategori}}. Nomor BIB kamu {{bib}}. Sampai jumpa di garis start!";
