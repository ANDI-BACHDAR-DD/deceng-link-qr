export type ToolSlug = "qr-studio" | "qris-dynamic" | "whatsapp-ops" | "shortlinks" | "biolink" | "secret-note";
export type Hue = "indigo" | "emerald" | "cyan" | "rose";

export type Tool = {
  slug: ToolSlug;
  name: string;
  /** For the tabs of the header, where there is room for one word. */
  short: string;
  summary: string;
  description: string;
  hue: Hue;
  /** Works before anybody signs in. The others keep something online, so it has to belong to somebody. */
  guest: boolean;
  /** Indonesian words too, because people search in the language they think in. */
  keywords: readonly string[];
};

export const TOOLS: readonly Tool[] = [
  {
    slug: "qr-studio",
    name: "QR studio",
    short: "QR",
    summary: "Codes in your own colours, and cards ready to print",
    description: "Codes for links, Wi-Fi, contacts, WhatsApp and places, with your colours and your logo. The content sits in the code itself, so it works for as long as the paper lasts.",
    hue: "indigo",
    guest: true,
    keywords: ["qr", "code", "kode", "generator", "logo", "wifi", "vcard", "kontak", "kartu", "cetak", "print", "svg", "png", "maps", "lokasi", "gradient", "warna"],
  },
  {
    slug: "qris-dynamic",
    name: "QRIS with amount",
    short: "QRIS",
    summary: "Turn the QRIS of your shop into one with the price filled in",
    description: "Upload the static QRIS of your shop, type the bill, and show a code with the amount already in it. Your customers no longer type it themselves, and no longer mistype it.",
    hue: "emerald",
    guest: true,
    keywords: ["qris", "nominal", "bayar", "pembayaran", "payment", "kasir", "cashier", "warung", "kafe", "umkm", "gopay", "ovo", "dana", "shopeepay", "rupiah", "emvco", "dinamis", "statis"],
  },
  {
    slug: "whatsapp-ops",
    name: "WhatsApp queue",
    short: "WhatsApp",
    summary: "Write to a number without saving it, or to a whole spreadsheet",
    description: "Start a chat with any number without saving the contact. Or open a spreadsheet, write one message with blanks for each name, and send it person by person from your own WhatsApp.",
    hue: "emerald",
    guest: true,
    keywords: ["whatsapp", "wa", "chat", "pesan", "message", "blast", "bulk", "excel", "xlsx", "csv", "nomor", "kontak", "peserta", "panitia", "undangan", "invitation"],
  },
  {
    slug: "shortlinks",
    name: "Short links",
    short: "Links",
    summary: "Short addresses you can change later, with their visits counted",
    description: "Give a long address a short name, point it somewhere else whenever you need to, and see how many people came, on what device and from which site.",
    hue: "cyan",
    guest: false,
    keywords: ["short", "link", "url", "pendek", "tautan", "shortener", "utm", "campaign", "kampanye", "analytics", "statistik", "klik", "click", "redirect"],
  },
  {
    slug: "biolink",
    name: "Bio page",
    short: "Bio",
    summary: "One page for all your links, and a contact card to save",
    description: "A page of your own for the link in your Instagram or TikTok profile: photo, shop, portfolio, WhatsApp, the way to your door, and a button that saves your contact.",
    hue: "indigo",
    guest: false,
    keywords: ["bio", "link", "linktree", "profile", "profil", "instagram", "tiktok", "kartu nama", "name card", "business card", "vcf", "kontak", "katalog", "portfolio", "portofolio"],
  },
  {
    slug: "secret-note",
    name: "Secret note",
    short: "Secret",
    summary: "A password or PIN that can be read once, then never again",
    description: "Write a password or a private message, and send a link that opens it once. It is encrypted on your device, and the key stays in the link, so the server can't read it.",
    hue: "rose",
    guest: true,
    keywords: ["secret", "rahasia", "note", "catatan", "password", "sandi", "pin", "encrypt", "enkripsi", "aes", "burn", "hapus", "private", "sekali baca"],
  },
];

export function toolBySlug(slug: string): Tool | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}

/**
 * How well a tool answers a search, from 0 to 1. Every typed word has to begin a word of the name or of the keywords.
 * Looser matching finds tools whose letters only happen to be in there somewhere.
 */
export function matchScore(name: string, query: string, keywords: readonly string[] = []): number {
  const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const typed = words(query);
  if (typed.length === 0) return 1;
  const inName = words(name);
  const inKeywords = keywords.flatMap(words);
  let score = 1;
  for (const word of typed) {
    if (inName.some((candidate) => candidate.startsWith(word))) continue;
    if (!inKeywords.some((candidate) => candidate.startsWith(word))) return 0;
    score = 0.6;
  }
  return score;
}
