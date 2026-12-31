import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import { blanksIn, chatLink, fill, FIRST_MESSAGE, nameColumn, peopleIn, phoneColumn, report, SAMPLE, tableFrom, type Table } from "@/lib/whatsapp/contacts";
import { ListProblem, readList } from "@/lib/whatsapp/read-file";

const file = (name: string, content: BlobPart) => new File([content], name);
const book = (rows: unknown[][], bookType: XLSX.BookType = "xlsx", before: unknown[][] | null = null) => {
  const workbook = XLSX.utils.book_new();
  if (before) XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(before), "Kosong");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), "Peserta");
  return new Uint8Array(XLSX.write(workbook, { type: "array", bookType }) as ArrayBuffer);
};
const PEOPLE = [["Nama", "No HP", "BIB"], ["Rina", 81234567890, 1042], ["Bagus", 6281234567891, 7], ["Dewi", "0812-3456-7892", "A-12"]];

describe("readList", () => {
  it.each(["xlsx", "biff8", "ods"] as const)("reads phone numbers that Excel took for numbers, from %s", async (type) => {
    const table = await readList(file(type === "biff8" ? "a.xls" : `a.${type}`, book(PEOPLE, type)));
    expect(table.columns).toEqual(["Nama", "No HP", "BIB"]);
    expect(table.rows.map((row) => row[1])).toEqual(["81234567890", "6281234567891", "0812-3456-7892"]);
    expect(peopleIn(table, phoneColumn(table), "").map(({ phone }) => phone)).toEqual(["6281234567890", "6281234567891", "6281234567892"]);
  });
  it("skips an empty sheet in front", async () => expect((await readList(file("a.xlsx", book(PEOPLE, "xlsx", [])))).rows).toHaveLength(3));
  it.each([[",", "\n"], [";", "\r\n"], ["\t", "\n"]])("reads a CSV with %j between its cells", async (comma, line) => {
    const text = [["Nama", "WhatsApp"], ["\"Sari, S.Pd\"", "081234567890"]].map((row) => row.join(comma)).join(line);
    expect(await readList(file("a.csv", `\uFEFF${text}`))).toEqual({ columns: ["Nama", "WhatsApp"], rows: [["Sari, S.Pd", "081234567890"]] });
  });
  it("reads the letters of an old CSV", async () => {
    expect((await readList(file("a.csv", new Uint8Array([...new TextEncoder().encode("nama,hp\nJos"), 0xe9, ...new TextEncoder().encode(",081234567890")])))).rows[0]?.[0]).toBe("José");
  });
  it.each([["a.pdf", "x", /Excel file/], ["a.csv", "nama,hp\n", /no people/], ["a.csv", `hp\n${"081234567890\n".repeat(2001)}`, /more than 2,000/]])("says what is wrong with %s", async (name, content, words) => {
    await expect(readList(file(name, content))).rejects.toThrow(words);
    await expect(readList(file(name, content))).rejects.toBeInstanceOf(ListProblem);
  });
});

describe("tableFrom", () => {
  it("names every column once and drops what is empty", () => {
    expect(tableFrom([["", ""], ["Nama", "nama", "", "HP", ""], ["A", "B", "x", "081234567890", ""], ["", "", "", "", ""]])).toEqual({ columns: ["Nama", "nama 2", "column 3", "HP"], rows: [["A", "B", "x", "081234567890"]] });
  });
  it("sees a list without headings", () => {
    expect(tableFrom([["Rina", "081234567890"], ["Bagus", "081234567891"]])).toEqual({ columns: ["column 1", "column 2"], rows: [["Rina", "081234567890"], ["Bagus", "081234567891"]] });
  });
});

describe("columns", () => {
  it("are recognised by what they hold", () => {
    const table: Table = { columns: ["nomor telepon rumah", "Nama Peserta", "WA"], rows: [["-", "Rina", "081234567890"], ["", "Bagus", "081234567891"]] };
    expect(phoneColumn(table)).toBe(2);
    expect(nameColumn(table, 2)).toBe(1);
  });
  it("prefer the one named after WhatsApp if two hold numbers", () => {
    expect(phoneColumn({ columns: ["nomor", "whatsapp"], rows: [["081234567890", "081234567891"]] })).toBe(1);
  });
  it("don't mistake a list without numbers", () => expect(phoneColumn({ columns: ["nama", "bib"], rows: [["Rina", "1042"]] })).toBe(-1));
});

describe("messages", () => {
  const columns = ["nama", "Kategori Lomba", "bib"];
  it("fill their blanks, however they are written", () => {
    expect(fill("Halo {{nama}}, {{ KATEGORI lomba }} nomor {{bib}}. {{nama}}!", columns, ["Rina", "5K", "1042"])).toBe("Halo Rina, 5K nomor 1042. Rina!");
  });
  it("keep a blank that no column has", () => expect(fill("{{nama}} {{ukuran}}", columns, ["Rina", "", ""])).toBe("Rina {{ukuran}}"));
  it("don't read what a cell says as a template", () => expect(fill("{{nama}}", columns, ["{{bib}} $& $1", "", "9"])).toBe("{{bib}} $& $1"));
  it("list their blanks once", () => expect(blanksIn("{{a}} {{ A }} {{b c}} {x} {{}}")).toEqual(["a", "b c"]));
  it("arrive whole in the link", () => {
    const message = "Halo & selamat pagi 😀\nNomor: 100%";
    expect(new URL(chatLink("6281234567890", message)).searchParams.get("text")).toBe(message);
    expect(chatLink("6281234567890", " ")).toBe("https://wa.me/6281234567890");
    expect(chatLink("6281234567890", "a b", "app")).toBe("whatsapp://send?phone=6281234567890&text=a%20b");
  });
});

describe("people", () => {
  it("who can't be written to are marked with the reason", () => {
    const table: Table = { columns: ["nama", "hp"], rows: [["A", "081234567890"], ["B", "0812"], ["", "+62 812-3456-7890"]] };
    expect(peopleIn(table, 1, "Halo {{nama}}")).toEqual([
      { id: 0, phone: "6281234567890", problem: null, missing: [] },
      { id: 1, phone: null, problem: "number", missing: [] },
      { id: 2, phone: "6281234567890", problem: "twice", missing: ["nama"] },
    ]);
  });
  it("of the sample cover each case", () => {
    const people = peopleIn(SAMPLE, phoneColumn(SAMPLE), FIRST_MESSAGE);
    expect(people.filter(({ problem }) => !problem)).toHaveLength(5);
    expect(people[4]?.missing).toEqual(["bib"]);
  });
  it("end up in a report that Excel shows and doesn't run", () => {
    expect(report({ columns: ["nama", "hp"], rows: [["=HYPERLINK(\"x\")", "+62 812"], ["Sari, S.Pd", "0812"]] }, (id) => (id ? "sent" : "waiting"))).toBe('\uFEFFnama,hp,status\r\n"\'=HYPERLINK(""x"")",+62 812,waiting\r\n"Sari, S.Pd",0812,sent');
  });
});
