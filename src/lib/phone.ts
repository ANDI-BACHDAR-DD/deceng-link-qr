/**
 * Turns a number the way people write it into the form that wa.me takes: digits only, country first.
 * Without a country it counts as Indonesian. Null when it can't be a phone number.
 */
export function normalizePhone(raw: string): string | null {
  const text = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(text)) return null;
  let digits = text.replace(/\D/g, "");
  const international = text.startsWith("+") || digits.startsWith("00");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (!international && digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (!international && digits.startsWith("8")) digits = `62${digits}`;
  else if (!international && !digits.startsWith("62")) return null;
  // "+62 0812…" is a common slip: the zero belongs to calls inside the country.
  if (digits.startsWith("620")) digits = `62${digits.slice(3)}`;
  if (digits.startsWith("62")) return /^62[2-9]\d{7,11}$/.test(digits) ? digits : null;
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/** 6281234567890 → +62 812-3456-7890 */
export function formatPhone(digits: string): string {
  if (!digits.startsWith("62")) return `+${digits}`;
  const rest = digits.slice(2);
  return `+62 ${[rest.slice(0, 3), rest.slice(3, 7), rest.slice(7)].filter(Boolean).join("-")}`;
}
