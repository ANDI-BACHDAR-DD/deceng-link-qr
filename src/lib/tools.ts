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
  steps: readonly string[];
  /** Indonesian words too, because people search in the language they think in. */
  keywords: readonly string[];
  phase: 2 | 3 | 4;
  ready: boolean;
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
    steps: ["Choose what the code holds, from a link to a Wi-Fi login", "Set colours, the shape of the dots and a logo in the middle", "Save a PNG of 1024 pixels or an SVG", "Print a Wi-Fi or contact card for the table"],
    keywords: ["qr", "code", "kode", "generator", "logo", "wifi", "vcard", "kontak", "kartu", "cetak", "print", "svg", "png", "maps", "lokasi", "gradient", "warna"],
    phase: 2,
    ready: false,
  },
  {
    slug: "qris-dynamic",
    name: "QRIS with amount",
    short: "QRIS",
    summary: "Turn the QRIS of your shop into one with the price filled in",
    description: "Upload the static QRIS of your shop, type the bill, and show a code with the amount already in it. Your customers no longer type it themselves, and no longer mistype it.",
    hue: "emerald",
    guest: true,
    steps: ["Upload a photo of your static QRIS, or paste its text", "Type the bill, or tap +10k, +25k, +50k and +100k", "Show the code on the full screen, or save it as a picture", "Everything is worked out on your device"],
    keywords: ["qris", "nominal", "bayar", "pembayaran", "payment", "kasir", "cashier", "warung", "kafe", "umkm", "gopay", "ovo", "dana", "shopeepay", "rupiah", "emvco", "dinamis", "statis"],
    phase: 2,
    ready: false,
  },
  {
    slug: "whatsapp-ops",
    name: "WhatsApp queue",
    short: "WhatsApp",
    summary: "Write to a number without saving it, or to a whole spreadsheet",
    description: "Start a chat with any number without saving the contact. Or open a spreadsheet, write one message with blanks for each name, and send it person by person from your own WhatsApp.",
    hue: "emerald",
    guest: true,
    steps: ["Type a number any way you like, and open the chat", "Open an Excel or CSV file with your contacts", "Write one message with blanks such as {{nama}} and {{bib}}", "Tap through the list, and see who has had theirs"],
    keywords: ["whatsapp", "wa", "chat", "pesan", "message", "blast", "bulk", "excel", "xlsx", "csv", "nomor", "kontak", "peserta", "panitia", "undangan", "invitation"],
    phase: 3,
    ready: false,
  },
  {
    slug: "shortlinks",
    name: "Short links",
    short: "Links",
    summary: "Short addresses you can change later, with their visits counted",
    description: "Give a long address a short name, point it somewhere else whenever you need to, and see how many people came, on what device and from which site.",
    hue: "cyan",
    guest: false,
    steps: ["Choose a name, such as /s/promo-lebaran", "Add campaign tags for Instagram, WhatsApp or print", "Change where it leads, or pause it, at any time", "See visits by day, by device and by site"],
    keywords: ["short", "link", "url", "pendek", "tautan", "shortener", "utm", "campaign", "kampanye", "analytics", "statistik", "klik", "click", "redirect"],
    phase: 4,
    ready: false,
  },
  {
    slug: "biolink",
    name: "Bio page",
    short: "Bio",
    summary: "One page for all your links, and a contact card to save",
    description: "A page of your own for the link in your Instagram or TikTok profile: photo, shop, portfolio, WhatsApp, the way to your door, and a button that saves your contact.",
    hue: "indigo",
    guest: false,
    steps: ["Choose your name, such as /@andi", "Add your links and see the page on a phone as you type", "Pick the colour of your brand", "Visitors save your contact with one tap"],
    keywords: ["bio", "link", "linktree", "profile", "profil", "instagram", "tiktok", "kartu nama", "name card", "business card", "vcf", "kontak", "katalog", "portfolio", "portofolio"],
    phase: 4,
    ready: false,
  },
  {
    slug: "secret-note",
    name: "Secret note",
    short: "Secret",
    summary: "A password or PIN that can be read once, then never again",
    description: "Write a password or a private message, and send a link that opens it once. It is encrypted on your device, and the key stays in the link, so the server can't read it.",
    hue: "rose",
    guest: true,
    steps: ["Write the note, and choose how long it may wait", "Your browser encrypts it before anything is sent", "Send the link to one person", "The note is deleted the moment it is opened"],
    keywords: ["secret", "rahasia", "note", "catatan", "password", "sandi", "pin", "encrypt", "enkripsi", "aes", "burn", "hapus", "private", "sekali baca"],
    phase: 3,
    ready: false,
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
