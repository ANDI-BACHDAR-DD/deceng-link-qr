/** What the server gets to keep. Neither part says anything about the text, not even its exact length. */
export type Sealed = { ciphertext: string; iv: string };

/** The largest text, in bytes of UTF-8, whose encrypted form still fits the table. */
export const MAX_BYTES = 18_000;
const BLOCK = 256;

const toBase64 = (bytes: Uint8Array): string => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
const fromBase64 = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));

/** Fills the text up to a full block, so that a PIN and a short sentence look the same from outside. */
function pad(text: string): Uint8Array<ArrayBuffer> {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > MAX_BYTES) throw new RangeError("Too long");
  const padded = new Uint8Array(Math.ceil((bytes.length + 4) / BLOCK) * BLOCK);
  new DataView(padded.buffer).setUint32(0, bytes.length);
  padded.set(bytes, 4);
  return padded;
}
function unpad(padded: Uint8Array): string {
  const length = new DataView(padded.buffer, padded.byteOffset).getUint32(0);
  if (length > padded.length - 4) throw new Error("Damaged");
  return new TextDecoder("utf-8", { fatal: true }).decode(padded.subarray(4, 4 + length));
}

/** Encrypts with AES-256-GCM and a new key for every note. The key comes back separately, and must never be sent anywhere. */
export async function seal(text: string): Promise<{ sealed: Sealed; key: string }> {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, pad(text));
  return { sealed: { ciphertext: toBase64(new Uint8Array(encrypted)), iv: toBase64(iv) }, key: toBase64(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") };
}

/** Throws unless the key is the right one and not a single bit was changed. */
export async function unseal({ ciphertext, iv }: Sealed, key: string): Promise<string> {
  const raw = fromBase64(key.replace(/-/g, "+").replace(/_/g, "/"));
  const imported = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  return unpad(new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(iv) }, imported, fromBase64(ciphertext))));
}

/** The key sits behind the #, the only part of an address that browsers keep to themselves. */
export const secretLink = (origin: string, id: string, key: string): string => `${origin}/secret/${id}#k=${key}`;

/** Null when the link lost its end on the way. Then the note must not be opened, because opening destroys it. */
export const keyFrom = (hash: string): string | null => /^#k=([A-Za-z0-9_-]{43})$/.exec(hash)?.[1] ?? null;

export const isNoteId = (id: string): boolean => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
