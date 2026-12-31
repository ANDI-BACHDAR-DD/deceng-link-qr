/** One field of an EMVCo code: two digits of name, two digits of length, then the value. */
export type Field = { tag: string; value: string };

/** Null unless the whole text is made of fields, to the last character. */
export function parseTlv(text: string): Field[] | null {
  const fields: Field[] = [];
  let at = 0;
  while (at < text.length) {
    const head = /^(\d{2})(\d{2})/.exec(text.slice(at, at + 4));
    if (!head?.[1] || !head[2]) return null;
    const length = Number(head[2]);
    const value = text.slice(at + 4, at + 4 + length);
    if (length === 0 || value.length !== length) return null;
    fields.push({ tag: head[1], value });
    at += 4 + length;
  }
  return fields;
}

export function writeTlv(fields: readonly Field[]): string {
  return fields.map(({ tag, value }) => {
    if (value.length > 99) throw new RangeError(`Field ${tag} is too long`);
    return `${tag}${String(value.length).padStart(2, "0")}${value}`;
  }).join("");
}
