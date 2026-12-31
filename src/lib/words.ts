/** Words that customers read, on screens and on paper. The studio itself speaks English, but a shop in Yogyakarta may not. */
export type Lang = "id" | "en";
export const WORDS = {
  id: {
    pay: "Bayar di sini", amount: "Jumlah", scanToPay: "Pindai dengan aplikasi apa pun yang menerima QRIS", shop: "NMID",
    link: "Pindai untuk membuka", linkLabel: "Atau buka", wifi: "Wi-Fi gratis", network: "Nama jaringan", password: "Kata sandi",
    contact: "Simpan kontak saya", name: "Nama", phone: "Telepon", email: "Email", whatsapp: "Chat dengan kami", place: "Temukan kami di sini", placeLabel: "Lokasi", text: "Pindai saya",
  },
  en: {
    pay: "Pay here", amount: "Amount", scanToPay: "Scan with any app that takes QRIS", shop: "NMID",
    link: "Scan to open", linkLabel: "Or go to", wifi: "Free Wi-Fi", network: "Network", password: "Password",
    contact: "Save my contact", name: "Name", phone: "Phone", email: "Email", whatsapp: "Chat with us", place: "Find us here", placeLabel: "Place", text: "Scan me",
  },
} as const satisfies Record<Lang, Record<string, string>>;
