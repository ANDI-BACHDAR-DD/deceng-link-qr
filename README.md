# Deceng Link & QR

QR codes that never expire, QRIS with the amount filled in, WhatsApp messages from a spreadsheet, short links, bio pages and notes that destroy themselves, in one app: **[deceng-link-qr.vercel.app](https://deceng-link-qr.vercel.app)**. Sister app of [Deceng PDF](https://deceng-pdf.vercel.app) and [Deceng Media](https://deceng-media.vercel.app).

![The start page: a pasted link becomes a QR code](public/og.png)

| Tool | What it does | Account |
|---|---|---|
| QR studio | Links, Wi-Fi, contacts, WhatsApp, places and text, with your colours and logo. PNG, SVG, and cards to print as A6 or as a table tent | No |
| QRIS with amount | Turns the static QRIS of a shop into one with the bill filled in, on a keypad for the counter | No |
| WhatsApp queue | Chat without saving a number, or work through an Excel or CSV list with a personal message for everybody | No |
| Secret note | Encrypted in the browser, readable once | No |
| Short links | Names you choose, addresses you can change, visits by day, device, site and country. Campaign tags work without an account | Yes |
| Bio page | `/@username` with links and a contact card. You can design it before you sign in | Yes |

The start page recognises what is pasted into it, makes a code from it at once and offers the tool that does more with it. The app can be installed, and every tool that needs no server works offline.

## How it fits together

```mermaid
flowchart TB
  subgraph browser[Browser of the owner]
    direction LR
    PH[Photo of a static QRIS] --> JS[jsQR] --> CK{CRC16, country,<br/>currency, not one-time} --> IN[Tag 01 = 12<br/>Tag 54 = amount<br/>Tag 63 = new CRC16] --> QR
    FO[Link, Wi-Fi, vCard, place, text] --> QR[QR matrix, look, logo] --> TS[Test scan] --> OUT[PNG, SVG, PDF card]
    XL[Excel or CSV] --> TP[Message with blanks] --> WA[wa.me, one tap per person]
    NT[Secret text] --> AE[AES-256-GCM,<br/>new key per note]
  end
  subgraph visitor[Browser of a visitor]
    RV[Open the secret] --> DE[Decrypt in memory]
  end
  AE -- "ciphertext, never the key" --> DB
  AE -. "key, only in the # part of the link" .-> DE
  DB -- "DELETE ... RETURNING, once" --> RV
  VI[Visitor] --> S["/s/name<br/>/@username<br/>(server, Singapore)"]
  S -- "four functions, one row at a time" --> DB[(Supabase<br/>schema deceng_link<br/>row-level security)]
  S -- "device, site, country<br/>no address, no cookie" --> DB
  OW[Signed-in owner] -- "own rows, through views" --> DB
```

## QRIS with an amount

A static QRIS is a list of fields: two digits of name, two of length, then the value. [`src/lib/qris/qris.ts`](src/lib/qris/qris.ts) changes three of them and leaves the rest as they are, in the same order:

| Tag | Static | With an amount |
|---|---|---|
| 01 | `11`, or missing | `12`, made for one bill |
| 54 | missing | the rupiah, such as `45000` |
| 63 | checksum | CRC16-CCITT (0x1021, from 0xFFFF) worked out again |

- The checksum is tested against the example that EMVCo prints in its specification (`A13A`), and every other field is compared before and after.
- Codes that are damaged, foreign, not in rupiah, or already made for one bill are refused with a reason. Amounts end at Rp10.000.000, the limit of Bank Indonesia for one payment.
- The photo is read in the browser. The code of the shop is kept in the storage of that browser until "Use another QRIS".
- **This page can't see payments**, and says so. Whether a payment app accepts a code made this way is up to the app, so try it with a small amount first.

## Secret notes

1. The browser makes a key of 256 bits and a starting value of 96, fills the text up to a full block so that its length says nothing, and encrypts it with AES-256-GCM ([`src/lib/secret/crypto.ts`](src/lib/secret/crypto.ts)).
2. Only the unreadable text goes to the database. The table has no column for a key or a person.
3. The key travels behind the `#` of the link. Browsers don't send that part to any server.
4. Opening is `DELETE ... RETURNING` in one statement, so two people who press the button together can't both get it. Previews in chat apps don't open anything, because the note is fetched by a click.
5. A link that lost its end is recognised before the note is touched. Unread notes are deleted after 15 minutes to 7 days, by a job that runs every ten minutes.

What this can't do: protect a link that is sent to the wrong person, or a device that somebody else controls. And as with every web app, you trust the site to deliver honest code.

## WhatsApp queue

- Lists are read in the browser (SheetJS, Papa Parse) and not uploaded. Numbers in any Indonesian or international spelling are understood, including those that Excel turned into numbers.
- `{{nama}}` and other column names are filled in for each person. Missing words, wrong numbers and double numbers are marked before anything is sent.
- One tap opens one chat, and the person presses send. The place in the list survives a closed page, for three days. This is slower than a robot on purpose. It lowers the risk that WhatsApp blocks an account and doesn't remove it, so write to people who expect it.

SheetJS comes from the npm mirror [`@e965/xlsx`](https://www.npmjs.com/package/@e965/xlsx) (0.20.3), because the `xlsx` package on npm stopped at 0.18.5, which has known security holes.

## Short links and bio pages

- `/s/name` is a redirect on the server. It stores the kind of device, the name of the site the visitor came from and the country, and nothing that could identify the visitor. That is why it counts visits, not people.
- Previews by chat apps and pages that a browser loads in advance aren't counted.
- `/@username` is drawn on the server. The contact card is a real `.vcf` file from the server, because the browsers inside Instagram and TikTok refuse files that a page makes by itself.
- Links that could run a script are refused by the form and again by the database.

## Codes that scan

Every code in the studio is scanned by the page itself in its final colours and with its logo. Colours that are too close, or light on dark, are called out. A logo covers at most a sixteenth of the code, and switches it to error correction H. The shapes were chosen by testing with zxing, OpenCV and jsQR on small, tilted, dim and blurred pictures ([`src/lib/qr/draw.ts`](src/lib/qr/draw.ts)).

## Database

[`supabase/migrations`](supabase/migrations) creates the schema `deceng_link` with `profiles`, `short_links`, `link_clicks`, `bio_profiles` and `secret_notes`. The app shares a Supabase project with its sister apps, so one account opens all three.

- Owners read and write their own rows through views with `security_invoker`. Nobody can write a visit count.
- Visitors can't read any table. They have four functions: follow a link, open a bio page by its exact name, store an encrypted note, open a note. Supabase's security advisor lists them as `SECURITY DEFINER` functions that anybody may call. That is on purpose: they are the only door for visitors, and each returns at most one row.
- [`src/db/schema.ts`](src/db/schema.ts) describes the same tables for Drizzle and gives the app its types. A test compares it with the migrations.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: without it, QR, QRIS and WhatsApp work and the rest explains itself
npm run dev
```

| Variable | Needed for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Accounts, short links, bio pages, secret notes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The same. The publishable key works too |

There is no service-role key and no database password: the policies and functions above do that work. Apply the migrations in order with the Supabase CLI or the SQL editor.

For sign-in, add `https://<your site>/auth/callback` to the redirect URLs in Supabase under Authentication, URL Configuration. The button for Google appears by itself once Google is switched on there. **The mail server that comes with Supabase only writes to members of your Supabase organisation, twice an hour.** Nobody else can create an account with an email address until you [connect a mail server of your own](https://supabase.com/docs/guides/auth/auth-smtp) or switch on Google.

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

The tests run the real migrations on Postgres in WebAssembly, and ask as a guest, as the owner and as somebody else. [GitHub Actions](.github/workflows/ci.yml) runs the same four steps on every push.

## Built with

Next.js 15 (App Router), React 19, TypeScript in strict mode, Tailwind CSS 4, Radix UI in the shadcn/ui style, Framer Motion, Zustand, Supabase, Drizzle, qrcode-generator, jsQR, jsPDF, SheetJS, Papa Parse, Vitest with PGlite.

## Made by

[Andi Bachdar Dachlan Daimina](https://andi-bachdar-dd.vercel.app) ([LinkedIn](https://www.linkedin.com/in/andi-bachdar-dd-62084a380))
